"""Run with python tests/test_owl_bridge.py. No private files or speech models."""
import http.client
import json
from pathlib import Path
import sys
import tempfile
import threading
import time
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "owl-image-analysis"))
import owl_bridge as bridge


class Connector(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.video = self.root / "selected.mp4"
        self.video.write_bytes(b"test video placeholder")
        self.lab = bridge.Lab(self.root, self.root, self.video, {"pt": {"language": "pt"}})
        self.server = bridge.HTTPServer(("127.0.0.1", 0), bridge.Handler)
        self.server.lab = self.lab
        self.addCleanup(self.server.server_close)
        thread = threading.Thread(target=self.server.serve_forever, args=(0.02,), daemon=True)
        thread.start()
        self.addCleanup(self.server.shutdown)
        self.req = dict(job="a"*32, sha256=self.lab.digest, language="pt", mode="advanced", roi=None)

    def request(self, action, payload, headers=None, method="POST"):
        conn = http.client.HTTPConnection(*self.server.server_address, timeout=5)
        values = {"Origin": bridge.ORIGIN, "Authorization": "Bearer " + self.lab.token,
                  "Content-Type": "application/json", **(headers or {})}
        try:
            conn.request(method, "/v1/" + action, json.dumps(payload), values)
            res = conn.getresponse()
            return res.status, json.loads(res.read()), res.getheader("Access-Control-Allow-Origin")
        finally:
            conn.close()

    def test_only_trusted_origin_and_literal_host(self):
        for change in [{"Origin": "null"}, {"Host": "localhost"}, {"Origin": bridge.ORIGIN + ".example"}]:
            self.assertEqual(self.request("pair", {}, change), (403, {}, None))
        self.assertEqual(self.request("pair", {}, {"Authorization": ""})[0], 401)
        self.assertEqual(self.request("pair?token=x", {})[0], 403)
        self.assertEqual(self.request("pair", {}, {"Access-Control-Request-Method": "POST"},
                                      "OPTIONS"), (200, {}, bridge.ORIGIN))
        status, data, _ = self.request("pair", {})
        self.assertEqual(status, 200)
        self.assertEqual(data, {"protocol": 1, "models": [{"language": "pt"}]})

    def test_rejected_requests_do_not_launch_a_process(self):
        with patch.object(bridge.subprocess, "Popen") as popen:
            for bad, code in [({"language": "es"}, 422), ({"mode": "unknown"}, 400),
                              ({"sha256": "f"*64}, 409), ({"job": "../x"}, 400),
                              ({"video": "other.mp4"}, 400), ({"padding": "x"*2000}, 400)]:
                self.assertEqual(self.request("start", {**self.req, **bad})[0], code)
            self.assertEqual(self.request("start", self.req, {"Content-Type": "text/plain"})[0], 400)
            self.assertEqual(self.request("status", {"job": self.req["job"]})[0], 404)
            popen.assert_not_called()

    def test_region_is_bounded(self):
        self.assertEqual(bridge.roi_arg(None), [])
        self.assertEqual(bridge.roi_arg([0, 0, .5, 1])[0], "--roi")
        for bad in ["bad", [True, 0, .5, .5], [0, 0, 0, 1], [.5, 0, .7, 1], [0, 0, float("nan"), 1]]:
            with self.assertRaises(ValueError):
                bridge.roi_arg(bad)

    def test_matching_config_and_token_order_for_each_language(self):
        base = self.root / "engines" / "AVSR"
        (base / "configs").mkdir(parents=True)
        for language, (ini, size) in bridge.CONFIGS.items():
            model = base / ini[:-4]
            lm = base / ("lm_" + language)
            for path in (model, lm):
                path.mkdir()
                (path / "model.pth").write_bytes(b"inert fixture")
            tokens = [str(i) for i in range(size)]
            (lm / "model.json").write_text(json.dumps({"n_vocab": size,
                "char_list_dict": {s: i for i, s in enumerate(tokens)}}))
            (model / "model.json").write_text(json.dumps([0, 0, {"char_list": tokens}]))
            (base / "configs" / ini).write_text(
                f"[input]\nmodality=video\n[decode]\nlm_weight=.4\n[model]\n"
                f"rnnlm={lm.name}/model.pth\nrnnlm_conf={lm.name}/model.json\n"
                f"model_path={model.name}/model.pth\nmodel_conf={model.name}/model.json")
            self.assertEqual(bridge.model_info(self.root, language)["symbols"], size)
            (model / "model.json").write_text(json.dumps({"char_list": tokens[::-1]}))
            with self.assertRaises(ValueError):
                bridge.model_info(self.root, language)

    def test_single_job_and_result_integrity(self):
        with patch.object(bridge, "model_info", return_value=self.lab.models["pt"]), \
                patch.object(bridge.subprocess, "Popen") as popen, patch.object(bridge.Lab, "watch"):
            proc = popen.return_value
            proc.poll.return_value = None
            self.assertEqual(self.request("start", self.req)[0], 202)
            self.assertEqual(self.request("start", {**self.req, "job": "b"*32})[0], 409)
            self.assertEqual(popen.call_count, 1)
            args, kwargs = popen.call_args
            self.assertIn(str(self.video), args[0])
            self.assertIn("--fusion", args[0])
            self.assertEqual(kwargs["env"]["TORCH_FORCE_WEIGHTS_ONLY_LOAD"], "1")
            self.assertNotIn(self.lab.token, str(args))
            proc.poll.return_value = 0
            self.lab.out.mkdir(parents=True)
            output = self.lab.out / "owl-neural-timeline.json"
            for key, value in [("language", "en"), ("mode", "deep"), ("source_sha256", "x"),
                               ("audio_used", True), ("visual_only", False), ("complete", False),
                               ("complete", True)]:
                report = dict(language="pt", mode="advanced", source_sha256=self.lab.digest,
                              audio_used=False, visual_only=True, complete=True, timeline={})
                report[key] = value
                output.write_text(json.dumps(report))
                status, result, _ = self.request("status", {"job": self.req["job"]})
                self.assertEqual(status, 200 if key == "complete" and value else 409)
                self.assertNotIn("timeline", result.get("report", {}))

    def test_expiry(self):
        self.lab.last = time.monotonic() - bridge.IDLE - 1
        self.assertFalse(self.lab.tick())


if __name__ == "__main__":
    unittest.main()
