"""Offline bridge for the existing OWL lab. Uses local interpreters and weights only."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import runpy
import time
import subprocess
import sys
import tempfile
import uuid


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def write_atomic(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False), encoding="utf-8")
    tmp.replace(path)


def read_json(path):
    return path.read_text(encoding="utf-8-sig")


def run(args, folder, env):
    result = subprocess.run([str(x) for x in args], cwd=folder, env=env, stdout=subprocess.PIPE,
                            encoding="utf-8", errors="replace", check=True)
    return result.stdout.strip()


def interpreter(root, virtual_env):
    return root / virtual_env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def parse_roi(value):
    try:
        x, y, w, h = map(float, value.split(","))
        if not (x >= 0 and y >= 0 and w >= 6 and h >= 6 and x+w <= 100.00001 and y+h <= 100.00001):
            raise ValueError
    except ValueError as err:
        raise argparse.ArgumentTypeError("Expected X,Y,W,H in percent within frame, minimum side 6%") from err
    return dict(x=x/100, y=y/100, w=w/100, h=h/100)


def contexts(windows):
    """One optional wider pass per group with continuous face evidence."""
    batch = []
    out = []

    def flush():
        if len(batch) >= 2:
            out.append(dict(start_frame=batch[0]["start_frame"], end_frame=batch[-1]["end_frame"],
                            start=batch[0]["start"], end=batch[-1]["end"], readable=True, context_safe=True))
        batch.clear()

    for window in windows:
        if not window.get("readable") or not window.get("context_safe"):
            flush()
            continue
        if batch and (window["start_frame"] != batch[-1]["end_frame"] or
                      window["end_frame"] - batch[0]["start_frame"] > 500):
            flush()
        batch.append(window)
    flush()
    return out


class Session:
    """Reuse only the known local 0.4 pipeline during this run."""
    def __init__(self, script, args):
        self.script = script
        self.args = args
        self.pipeline = None

    def read(self, clip, marks):
        old_argv, old_cwd = sys.argv, Path.cwd()
        try:
            os.chdir(self.script.parent / "engines" / "AVSR")
            if self.pipeline is None:
                sys.argv = [str(self.script), "--video", str(clip), "--landmarks", str(marks),
                            "--language", self.args.language, "--mode", self.args.mode]
                state = runpy.run_path(str(self.script), run_name="__main__")
                report = state["report"]
                if report.get("version") == "0.4.0-dev" and callable(state.get("pipeline")):
                    self.pipeline = state["pipeline"]
                return report
            started = time.monotonic()
            result = self.pipeline(str(clip), str(marks))
            if not isinstance(result, list):
                raise RuntimeError("Unexpected predictions")
            return dict(visual_only=True, audio_used=False, language=self.args.language,
                        best_hypothesis=result[0]["text"] if result else None,
                        alternatives=result[1:], processing_seconds=round(time.monotonic()-started, 2))
        finally:
            sys.argv = old_argv
            os.chdir(old_cwd)


def isolated(py, neural, clip, marks, args, engine, env):
    output = run([py, neural, "--video", clip, "--landmarks", marks,
                  "--language", args.language, "--mode", args.mode], engine, env)
    reports = re.findall(r"(?im)^Report:\s*(.+?\.json)\s*$", output)
    if not reports:
        raise RuntimeError("The private engine did not emit a Report path")
    source = (engine / reports[-1].strip()).resolve(strict=True)
    return json.loads(read_json(source))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--video", required=True, type=Path)
    parser.add_argument("--root", type=Path, default=Path(r"C:\AI_STUDIO_OWL\OWL_IMAGE_ANALYSIS"))
    parser.add_argument("--language", default="pt", choices=["pt", "en", "es"])
    parser.add_argument("--mode", default="advanced", choices=["fast", "advanced", "deep"])
    parser.add_argument("--plan-only", action="store_true", help="Run the visual tracker without speech weights")
    parser.add_argument("--fusion", action="store_true", help="Compare visual windows and continuous contexts")
    parser.add_argument("--roi", type=parse_roi, help="X,Y,W,H in percent (screen recordings)")
    parser.add_argument("--report-id", default=uuid.uuid4().hex[:12], help=argparse.SUPPRESS)
    parser.add_argument("--expected-sha256", help=argparse.SUPPRESS)
    args = parser.parse_args()
    if not re.fullmatch(r"[a-f0-9]{12}", args.report_id):
        parser.error("Invalid report ID")
    root = args.root.resolve(strict=True)
    video = args.video.resolve(strict=True)
    py = interpreter(root, ".venv")
    tracker = interpreter(root, ".venv-tracking")
    engine = root / "engines" / "AVSR"
    adaptive = Path(__file__).resolve().with_name("adaptive.py")
    tracking = root / "owl_tracking.py"
    neural = root / "owl_intelligence.py"
    needed = [video, adaptive, tracker, py]
    if not args.plan_only:
        needed.extend([engine, tracking, neural])
    for f in needed:
        if not f.exists():
            raise FileNotFoundError(f"Required local lab component missing: {f}")

    env = dict(os.environ, PYTHONIOENCODING="utf-8", PYTHONPATH=str(engine))
    if args.fusion and not args.plan_only:
        env["TORCH_FORCE_WEIGHTS_ONLY_LOAD"] = "1"
        if Path(sys.executable).absolute() != py.absolute():
            if env.get("OWL_FUSION_CHILD"):
                raise RuntimeError("Unexpected interpreter for the AVSR session")
            env["OWL_FUSION_CHILD"] = "1"
            return subprocess.run([str(py), str(Path(__file__).resolve()), *sys.argv[1:]], env=env, check=True)
        os.environ["TORCH_FORCE_WEIGHTS_ONLY_LOAD"] = "1"
    ffmpeg = run([py, "-c", "import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())"], root, env)
    out = root / "reports" / ("adaptive_" + args.report_id)
    out.mkdir(parents=True)
    report_path = out / "owl-neural-timeline.json"
    report = dict(version="0.5.2", audio_used=False, contexts=[], roi=args.roi, visual_only=True, verified=False, language=args.language,
                  mode=args.mode, source_sha256=digest(video), complete=False, segments=[])
    if args.expected_sha256 and report["source_sha256"] != args.expected_sha256:
        raise ValueError("Selected video changed since pairing. Restart the local connector.")
    print("Output:", out, flush=True)

    def encode(src, target, filters):
        run([ffmpeg, "-nostdin", "-hide_banner", "-loglevel", "error",
             "-protocol_whitelist", "file,pipe", "-i", src, "-map", "0:v:0", "-an", "-sn", "-dn",
             "-map_metadata", "-1", "-map_chapters", "-1", "-vf", filters,
             "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", target], root, env)

    # Temporary video and face crops are removed even if inference fails.
    with tempfile.TemporaryDirectory(prefix="working_", dir=out) as temp:
        workspace = Path(temp)
        normal = workspace / "visual.mp4"
        filters = "setpts=PTS-STARTPTS,fps=25,"
        if args.roi:
            r = args.roi
            filters += f"crop=iw*{r['w']:.8f}:ih*{r['h']:.8f}:iw*{r['x']:.8f}:ih*{r['y']:.8f},"
        encode(video, normal, filters + "scale=trunc(iw/2)*2:trunc(ih/2)*2")
        plan_file = out / "plan.json"
        run([tracker, adaptive, normal, plan_file], root, env)
        timeline = json.loads(read_json(plan_file))
        if args.roi:
            timeline["roi"] = args.roi
            write_atomic(plan_file, timeline)
        report["timeline"] = timeline
        print(f"Frames {timeline['frames']} | face coverage {timeline['face_coverage']}%")
        if args.plan_only:
            print("OWL PLAN:", plan_file)
            return

        session = Session(neural, args) if args.fusion else None

        def process(window, kind, i):
            nonlocal session
            item = dict(start=window["start"], end=window["end"], best_hypothesis=None, alternatives=[])
            if not window.get("readable", not args.fusion):
                return dict(item, status="unreadable")
            if args.fusion and not window.get("context_safe"):
                return dict(item, status="discontinuity")
            clip, marks = workspace / f"{kind}{i}.mp4", workspace / f"{kind}{i}.pkl"
            start, end = window["start_frame"], window["end_frame"]
            try:
                encode(normal, clip, f"trim=start_frame={start}:end_frame={end},setpts=PTS-STARTPTS")
                coverage = run([tracker, tracking, clip, marks], engine, env)
                if args.fusion:
                    counts = re.findall(r"(?im)^(?:Frames|Detected):\s*(\d+)", coverage)
                    if [int(n) for n in counts] != [end-start, end-start]:
                        return dict(item, status="tracking_gap")
                if session:
                    try:
                        data = session.read(clip, marks)
                        item["route"] = "AVSR/session"
                        if session.pipeline is None:
                            session = None
                    except (Exception, SystemExit) as err:
                        print("Session unavailable, falling back:", type(err).__name__)
                        session = None
                if "route" not in item:
                    data = isolated(py, neural, clip, marks, args, engine, env)
                    item["route"] = "AVSR/process"
                if args.fusion and (data.get("visual_only") is not True or
                                    data.get("audio_used") is not False or
                                    data.get("language") != args.language):
                    raise ValueError("Mismatched model output")
                return dict(item, best_hypothesis=data.get("best_hypothesis"),
                            alternatives=data.get("alternatives", []),
                            processing_seconds=data.get("processing_seconds"))
            except (OSError, RuntimeError, ValueError, subprocess.SubprocessError) as err:
                if kind != "contexts":
                    raise
                print("Adaptive results preserved:", type(err).__name__)
                return dict(item, status="context_unavailable")
            finally:
                clip.unlink(missing_ok=True)
                marks.unlink(missing_ok=True)

        windows = timeline["segments"]
        if args.fusion and any("context_safe" not in w for w in windows):
            raise RuntimeError("Fusion requires the matching adaptive.py (0.5.1)")
        for kind, sections in [("segments", windows), ("contexts", contexts(windows) if args.fusion else [])]:
            for i, window in enumerate(sections):
                print(f"{kind} {i+1}/{len(sections)}", flush=True)
                report[kind].append(process(window, kind, i))
                write_atomic(report_path, report)

    report["complete"] = True
    write_atomic(report_path, report)
    print("OWL REPORT:", report_path)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as error:
        print(f"OWL lab: {error}", file=sys.stderr)
        sys.exit(1)
