r"""OWL Image Analysis · conexão local do estúdio, Python 3.11+.

python -I owl_bridge.py --video "C:\AI_STUDIO_OWL\OWL_IMAGE_ANALYSIS\tests\owl_visual_pt.mp4"
Sem --video, escolha o arquivo na janela. O navegador nunca envia um caminho ou vídeo.
Use somente com scripts e pesos de confiança na instalação privada.
"""
from __future__ import annotations

import argparse
import configparser
import hashlib
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import math
import os
from pathlib import Path
import re
import secrets
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time

# Vite embeds the two matching public sources in the single-file download.
BUNDLE = {}
ORIGIN = "https://aistudioowl.vercel.app"
PORT = 18741
DEFAULT_ROOT = Path(r"C:\AI_STUDIO_OWL\OWL_IMAGE_ANALYSIS")
CONFIGS = {
    "pt": ("CMUMOSEAS_V_PT_WER51.4.ini", 43),
    "en": ("LRS2_V_WER26.1.ini", 41),
    "es": ("CMUMOSEAS_V_ES_WER44.5.ini", 37),
}
LIMIT = 5 * 1024 * 1024
IDLE = 30 * 60
TIMEOUT = 2 * 60 * 60


def python(root, env):
    return root / env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def sha256(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def model_info(root, language):
    """Check the installed AVSR layout, never deserialize a .pth at startup."""
    engine = (root / "engines" / "AVSR").resolve()
    name, size = CONFIGS[language]
    cfg = configparser.ConfigParser(interpolation=None)
    cfg.read_string((engine / "configs" / name).read_text(encoding="utf-8-sig"))
    weight = cfg.getfloat("decode", "lm_weight")
    if cfg.get("input", "modality") != "video" or not math.isfinite(weight) or weight <= 0:
        raise ValueError("modalidade ou lm_weight inválido")
    paths = {}
    for key in ("model_conf", "model_path", "rnnlm", "rnnlm_conf"):
        raw = cfg.get("model", key)
        if raw.startswith(("\\", "/")) or Path(raw).drive or ".." in Path(raw).parts:
            raise ValueError(key)
        path = (engine / raw).resolve()
        if not path.is_relative_to(engine) or not path.is_file() or not path.stat().st_size:
            raise ValueError(key)
        folder = "lm_" + language if key.startswith("rnnlm") else name[:-4]
        if path.parent.name != folder or path.name != ("model.json" if key.endswith("conf") else "model.pth"):
            raise ValueError("modelo diferente do idioma selecionado")
        paths[key] = path
    if paths["model_path"].samefile(paths["rnnlm"]):
        raise ValueError("pesos duplicados")

    def args(key):
        if paths[key].stat().st_size > 16_000_000:
            raise ValueError(key)
        data = json.loads(paths[key].read_text(encoding="utf-8-sig"))
        return data[2] if isinstance(data, list) else data

    visual, lm = args("model_conf"), args("rnnlm_conf")
    tokens = lm["char_list_dict"]
    if (visual.get("labels_type", "char") != "char" or lm["n_vocab"] != size
            or sorted(tokens.values()) != list(range(size))
            or visual["char_list"] != sorted(tokens, key=tokens.get)):
        raise ValueError("vocabulário incompatível")
    return dict(language=language, symbols=size, lm_weight=weight)


def inventory(root):
    for path in (python(root, ".venv"), python(root, ".venv-tracking"),
                 root / "owl_tracking.py", root / "owl_intelligence.py"):
        if not path.is_file():
            raise FileNotFoundError(path)
    models = {}
    for lang in CONFIGS:
        try:
            models[lang] = model_info(root, lang)
            print(lang.upper(), "configuração disponível", flush=True)
        except (configparser.Error, OSError, ValueError, LookupError, AttributeError, TypeError) as err:
            print(lang.upper(), "indisponível:", err)
    if not models:
        raise RuntimeError("Nenhuma configuração AVSR compatível")
    return models


def roi_arg(roi):
    if roi is None:
        return []
    if not isinstance(roi, list) or len(roi) != 4 or not all(
            type(v) in (float, int) and 0 <= v <= 1 for v in roi):
        raise ValueError("roi")
    x, y, w, h = roi
    if min(w, h) < .06 or max(x+w, y+h) > 1.00000001:
        raise ValueError("roi")
    return ["--roi", ",".join(f"{v*100:.8f}" for v in roi)]


class Lab:
    """Only the local console selects the input. One foreground job per session."""
    def __init__(self, root, scripts, video, models):
        self.root, self.scripts, self.video, self.models = root, scripts, video, models
        self.digest = sha256(video)
        self.token = secrets.token_hex(16)
        self.last = time.monotonic()
        self.job = None
        self.process = None
        self.terminal = None
        self.progress = {"state": "tracking"}

    def start(self, req):
        if set(req) != {"job", "language", "mode", "roi", "sha256"}:
            raise ValueError("schema")
        lang, mode = req["language"], req["mode"]
        if mode not in ("fast", "advanced", "deep"):
            raise ValueError("mode")
        if not isinstance(lang, str) or lang not in self.models:
            return 422, {"error": "language"}
        if req["sha256"] != self.digest:
            return 409, {"error": "different-source"}
        if self.process and self.process.poll() is None:
            return 409, {"error": "busy"}
        if self.job == req["job"]:
            return 409, {"error": "duplicate"}
        if model_info(self.root, lang) != self.models[lang]:
            return 422, {"error": "language"}
        report_id = secrets.token_hex(6)
        command = [python(self.root, ".venv"), self.scripts / "run_local.py",
                   "--root", self.root, "--video", self.video, "--language", lang,
                   "--mode", mode, "--fusion", "--report-id", report_id,
                   "--expected-sha256", self.digest, *roi_arg(req["roi"])]
        out = self.root / "reports" / ("adaptive_" + report_id)
        if out.exists():
            raise FileExistsError(out)
        env = dict(os.environ, PYTHONIOENCODING="utf-8", PYTHONUTF8="1",
                   PYTHONPATH=str(self.root / "engines" / "AVSR"), TORCH_FORCE_WEIGHTS_ONLY_LOAD="1")
        env.pop("TORCH_FORCE_NO_WEIGHTS_ONLY_LOAD", None)
        env.pop("OWL_FUSION_CHILD", None)
        self.process = subprocess.Popen(
            [str(v) for v in command], cwd=self.root, env=env, stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE, encoding="utf-8", errors="replace",
            start_new_session=os.name != "nt",
            creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if os.name == "nt" else 0)
        self.job, self.out, self.lang, self.mode = req["job"], out, lang, mode
        self.started, self.terminal = time.monotonic(), None
        self.progress = {"state": "tracking"}
        threading.Thread(target=self.watch, args=(self.process,), daemon=True).start()
        return 202, {"state": "tracking"}

    def watch(self, proc):
        with proc.stdout as lines:
            for line in lines:
                match = re.fullmatch(r"(segments|contexts) (\d+)/(\d+)", line.strip())
                if match and self.process is proc:
                    self.progress = dict(state=match[1], current=int(match[2]), total=int(match[3]))
                print(line.rstrip().encode(sys.stdout.encoding or "utf-8", "replace")
                      .decode(sys.stdout.encoding or "utf-8"), flush=True)

    def stop(self, reason):
        proc = self.process
        if not proc or proc.poll() is not None:
            return
        self.terminal = reason
        if os.name == "nt":
            exe = Path(os.environ["SystemRoot"]) / "System32" / "taskkill.exe"
            subprocess.run([str(exe), "/PID", str(proc.pid), "/T", "/F"], timeout=10, check=False)
        else:
            try:
                os.killpg(proc.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
        proc.wait(timeout=10)
        # A forced exit bypasses TemporaryDirectory in run_local. Keep JSON reports.
        for tmp in self.out.glob("working_*"):
            if tmp.is_dir() and not tmp.is_symlink():
                shutil.rmtree(tmp)

    def tick(self):
        now = time.monotonic()
        if self.process and self.process.poll() is None and now - self.started > TIMEOUT:
            self.stop("timeout")
        return now - self.last < IDLE

    def dispatch(self, action, req):
        if not isinstance(req, dict):
            raise ValueError("schema")
        self.last = time.monotonic()
        if action == "pair" and not req:
            return 200, {"protocol": 1, "models": list(self.models.values())}
        if not isinstance(req.get("job"), str) or not re.fullmatch("[0-9a-f]{32}", req["job"]):
            raise ValueError("job")
        if action == "start":
            return self.start(req)
        if set(req) != {"job"} or req["job"] != self.job:
            return 404, {"error": "unknown-job"}
        if action == "cancel":
            self.stop("cancelled")
            return 200, {"state": "cancelled"}
        if action != "status":
            raise ValueError("action")
        if self.terminal:
            return 409, {"error": self.terminal}
        result = self.process.poll()
        if result is None:
            return 200, self.progress
        if result:
            return 500, {"error": "engine"}
        path = self.out / "owl-neural-timeline.json"
        if path.stat().st_size > LIMIT:
            return 413, {"error": "size"}
        report = json.loads(path.read_text(encoding="utf-8"))
        if (report.get("source_sha256") != self.digest or report.get("language") != self.lang
                or report.get("mode") != self.mode or report.get("visual_only") is not True
                or report.get("audio_used") is not False or report.get("complete") is not True):
            return 409, {"error": "mismatch"}
        report.pop("timeline", None)
        return 200, {"state": "done", "report": report}


class Handler(BaseHTTPRequestHandler):
    # Single-threaded HTTP dispatch serializes starts. Inference is a child process.
    timeout = 4

    def log_message(self, *args):
        pass

    def allowed(self):
        return (self.headers.get_all("Host") == [f"127.0.0.1:{self.server.server_port}"]
                and self.headers.get_all("Origin") == [ORIGIN]
                and self.path in ("/v1/pair", "/v1/start", "/v1/status", "/v1/cancel"))

    def send_json(self, code, data):
        body = json.dumps(data, ensure_ascii=False, allow_nan=False).encode("utf-8")
        self.send_response(code)
        if self.allowed():
            self.send_header("Access-Control-Allow-Origin", ORIGIN)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Headers", "authorization, content-type")
            self.send_header("Access-Control-Allow-Methods", "POST")
            self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        if self.allowed() and self.headers.get("Access-Control-Request-Method") == "POST":
            self.send_json(200, {})
        else:
            self.send_json(403, {})

    def do_POST(self):
        if not self.allowed():
            return self.send_json(403, {})
        lab = self.server.lab
        if not secrets.compare_digest(self.headers.get("Authorization", "").encode(), b"Bearer " + lab.token.encode()):
            return self.send_json(401, {"error": "token"})
        if (self.headers.get_content_type() != "application/json" or "Transfer-Encoding" in self.headers
                or len(self.headers.get_all("Content-Length", [])) != 1
                or not re.fullmatch(r"[0-9]{1,4}", self.headers["Content-Length"])
                or int(self.headers["Content-Length"]) > 1024):
            return self.send_json(400, {"error": "schema"})
        try:
            req = json.loads(self.rfile.read(int(self.headers["Content-Length"])).decode("utf-8"))
            code, data = lab.dispatch(self.path[4:], req)
        except (ValueError, TypeError, OverflowError, LookupError, RecursionError):
            code, data = 400, {"error": "schema"}
        except (OSError, subprocess.SubprocessError, configparser.Error, AttributeError) as err:
            print("OWL:", err, file=sys.stderr)
            code, data = 500, {"error": "engine"}
        self.send_json(code, data)


def choose_file():
    from tkinter import Tk, filedialog
    window = Tk()
    window.withdraw()
    try:
        name = filedialog.askopenfilename(title="OWL · Selecione o mesmo vídeo que abrirá no estúdio")
    finally:
        window.destroy()
    if not name:
        raise SystemExit("Nenhum vídeo selecionado.")
    return Path(name)


def main():
    parser = argparse.ArgumentParser(description="Conexão local para leitura labial · OWL")
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    parser.add_argument("--video", type=Path)
    parser.add_argument("--check", action="store_true", help="verificar configurações sem abrir a porta")
    args = parser.parse_args()
    root = args.root.resolve(strict=True)
    models = inventory(root)
    if args.check:
        return
    video = (args.video or choose_file()).resolve(strict=True)
    if not video.is_file():
        raise ValueError("Arquivo de vídeo inválido")
    with tempfile.TemporaryDirectory(prefix="owl_bridge_") as temp:
        scripts = Path(temp) if BUNDLE else Path(__file__).resolve().parent
        for name in ("adaptive.py", "run_local.py"):
            if BUNDLE:
                (scripts / name).write_text(BUNDLE[name], encoding="utf-8")
            if not (scripts / name).is_file():
                raise FileNotFoundError(name)
        lab = Lab(root, scripts, video, models)
        with HTTPServer(("127.0.0.1", PORT), Handler) as server:
            server.lab = lab
            server.timeout = 1
            print(f"\nArquivo local: {video.name}\n{ORIGIN}/tools/owl-image-analysis/#avsr")
            print("Código privado para a página (não envie no chat):", lab.token, flush=True)
            print("Deixe esta janela aberta. Ctrl+C encerra. Expira após 30 minutos sem uso.", flush=True)
            try:
                while lab.tick():
                    server.handle_request()
            except KeyboardInterrupt:
                pass
            finally:
                lab.stop("cancelled")


if __name__ == "__main__":
    try:
        main()
    except (OSError, RuntimeError, ValueError, ImportError, subprocess.SubprocessError) as error:
        sys.exit(f"OWL: {error}")
