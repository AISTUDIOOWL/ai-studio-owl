"""Offline bridge for the existing OWL lab. Uses local interpreters and weights only."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--video", required=True, type=Path)
    parser.add_argument("--root", type=Path, default=Path(r"C:\AI_STUDIO_OWL\OWL_IMAGE_ANALYSIS"))
    parser.add_argument("--language", default="pt", choices=["pt", "en", "es"])
    parser.add_argument("--mode", default="advanced", choices=["fast", "advanced", "deep"])
    parser.add_argument("--plan-only", action="store_true", help="Run the visual tracker without speech weights")
    args = parser.parse_args()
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
    ffmpeg = run([py, "-c", "import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())"], root, env)
    out = root / "reports" / ("adaptive_" + uuid.uuid4().hex[:12])
    out.mkdir(parents=True)
    report_path = out / "owl-neural-timeline.json"
    report = dict(version="0.5.0", visual_only=True, verified=False, language=args.language,
                  mode=args.mode, source_sha256=digest(video), complete=False, segments=[])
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
        encode(video, normal, "setpts=PTS-STARTPTS,fps=25,scale=trunc(iw/2)*2:trunc(ih/2)*2")
        plan_file = out / "plan.json"
        run([tracker, adaptive, normal, plan_file], root, env)
        timeline = json.loads(read_json(plan_file))
        report["timeline"] = timeline
        print(f"Frames {timeline['frames']} | face coverage {timeline['face_coverage']}%")
        if args.plan_only:
            print("OWL PLAN:", plan_file)
            return

        for i, window in enumerate(timeline["segments"]):
            print(f"Window {i+1}/{len(timeline['segments'])}", flush=True)
            item = dict(start=window["start"], end=window["end"], best_hypothesis=None, alternatives=[])
            if window.get("readable", True):
                clip = workspace / f"clip_{i}.mp4"
                marks = workspace / f"marks_{i}.pkl"
                start, end = window["start_frame"], window["end_frame"]
                encode(normal, clip, f"trim=start_frame={start}:end_frame={end},setpts=PTS-STARTPTS")
                run([tracker, tracking, clip, marks], engine, env)
                output = run([py, neural, "--video", clip, "--landmarks", marks,
                              "--language", args.language, "--mode", args.mode], engine, env)
                reports = re.findall(r"(?im)^Report:\s*(.+?\.json)\s*$", output)
                if not reports:
                    raise RuntimeError("The private engine did not emit a Report path")
                source = (engine / reports[-1].strip()).resolve(strict=True)
                data = json.loads(read_json(source))
                item.update(best_hypothesis=data.get("best_hypothesis"),
                            alternatives=data.get("alternatives", []),
                            processing_seconds=data.get("processing_seconds"))
                clip.unlink(missing_ok=True)
                marks.unlink(missing_ok=True)
            else:
                item["status"] = "unreadable"
            report["segments"].append(item)
            # Preserve earlier results when an expensive CPU run is interrupted.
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
