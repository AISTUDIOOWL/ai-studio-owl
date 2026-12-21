"""Run with python tests/test_owl_visual_lab.py. No weights, audio or external packages."""
import argparse
import os
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "owl-image-analysis"))
from run_local import Session, contexts, parse_roi


class VisualLab(unittest.TestCase):
    def test_percent_bounds(self):
        self.assertEqual(parse_roi("25,10,50,70")["w"], .5)
        for bad in ["25,10,100,70", "bad", "1,1,5,80", "nan,0,10,50", "0,0,50,50;"]:
            with self.assertRaises(argparse.ArgumentTypeError):
                parse_roi(bad)

    def test_safe_contexts(self):
        parts = [dict(start_frame=100*i, end_frame=100*i+100, start=4*i, end=4*i+4,
                      context_safe=True, readable=True) for i in range(7)]
        self.assertEqual([x["end"] for x in contexts(parts)], [20, 28])
        parts[1]["context_safe"] = False
        self.assertFalse(contexts(parts[:3]))
        self.assertFalse(contexts([parts[0], parts[2]]))
        self.assertFalse(contexts([{}, {}]))

    def test_session_reuses_local_pipeline_and_restores_process(self):
        old = (os.getcwd(), sys.argv)
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "engines" / "AVSR").mkdir(parents=True)
            script = root / "test.py"
            script.write_text(
                "report=dict(version='0.4.0-dev',best_hypothesis='first')\n"
                "def pipeline(video, marks): return [dict(text='next')]\n", encoding="utf-8")
            session = Session(script, argparse.Namespace(language="pt", mode="advanced"))
            self.assertEqual(session.read("video", "marks")["best_hypothesis"], "first")
            script.unlink()
            self.assertEqual(session.read("video", "marks")["best_hypothesis"], "next")
            self.assertEqual(old, (os.getcwd(), sys.argv))


if __name__ == "__main__":
    unittest.main()
