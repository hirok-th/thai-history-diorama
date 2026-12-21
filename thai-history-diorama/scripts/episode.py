"""Plan a new Korea V3 episode or check the final file. No rendering or network calls."""
import argparse
import json
import subprocess
import sys
from fractions import Fraction
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[1] / "assets"
cfg = json.loads((ASSETS / "korea-v3.json").read_text(encoding="utf-8-sig"))
if cfg["style"]["id"] != "korea-v3" or cfg["video"]["fps"] != 48:
    raise ValueError("Use the approved Korea V3 profile")
release = json.loads((ASSETS / "global-tales.json").read_text(encoding="utf-8-sig"))

def plan(topic, seconds, preview):
    guide = cfg["chapter_guide"]
    if seconds <= 120:
        guide = [{"seconds": w, "focus": f} for w, f in
                 [(1, "เปิดคำถาม"), (4, "เล่าเหตุและผล"), (1, "เฉลยและปิดเรื่อง")]]
    fps = cfg["video"]["fps"]
    frames = seconds * fps
    total = sum(c["seconds"] for c in guide)
    elapsed = start = 0
    chapters = []
    for i, c in enumerate(guide, start=1):
        elapsed += c["seconds"]
        end = round(frames * elapsed / total)
        chapters.append(dict(chapter=i, first_frame=start, end_exclusive=end,
                             start_s=round(start / fps, 6), end_s=round(end / fps, 6),
                             purpose=c["focus"]))
        start = end
    return dict(topic=topic, version=cfg["version"], preview=preview, seconds=seconds,
                frames=frames, samples_per_channel=seconds * cfg["audio"]["sample_rate"],
                video=cfg["video"], audio=cfg["audio"], narrator=cfg["voice"]["narrator"]["name"],
                characters=cfg["voice"]["characters"]["name"], chapters=chapters,
                style=cfg["style"], reference=cfg["reference"], voice=cfg["voice"],
                subtitles=cfg["subtitles"], release=release,
                response_footer=cfg["response_footer"])

def check_video(path, spec):
    raw = subprocess.check_output(["ffprobe", "-v", "error", "-show_streams",
                                   "-of", "json", str(path)])
    streams = json.loads(raw)["streams"]
    errors = []
    for key in ("video", "audio"):
        stream = next((s for s in streams if s.get("codec_type") == key), None)
        if not stream:
            errors.append("Missing " + key)
            continue
        expected = spec[key]
        for field in ("codec", "width", "height", "channels", "sample_rate"):
            if field in expected:
                val = stream.get("codec_name" if field == "codec" else field)
                if str(val) != str(expected[field]):
                    errors.append(f"{field} = {val}, expected {expected[field]}")
        if key == "video":
            if Fraction(stream["avg_frame_rate"]) != expected["fps"]:
                errors.append("Unexpected frame rate")
            if stream.get("nb_frames") != str(spec["frames"]):
                errors.append(f"Expected {spec['frames']} frames, got {stream.get('nb_frames')}")
        if abs(float(stream.get("duration", -1)) - spec["seconds"]) > 1 / spec["video"]["fps"]:
            errors.append(f"{key} duration differs from {spec['seconds']} seconds")
    if errors:
        raise ValueError(" | ".join(errors))

def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("topic", help="Episode title or topic")
    parser.add_argument("--preview", action="store_true", help="Explicitly requested short preview")
    parser.add_argument("--seconds", type=int, help="Override duration for this request")
    parser.add_argument("--out", type=Path, help="New JSON plan, never overwrites")
    parser.add_argument("--video", type=Path, help="Check a finished MP4 against the requested settings")
    args = parser.parse_args()
    seconds = args.seconds if args.seconds is not None else cfg["short_preview_seconds" if args.preview else "default_seconds"]
    if seconds <= 0 or not args.topic.strip():
        parser.error("Provide a topic and positive seconds")
    result = plan(args.topic.strip(), seconds, args.preview)
    if args.video:
        try:
            check_video(args.video, result)
        except ValueError as e:
            parser.error(str(e))
        print("Verified", args.video, result["seconds"], "s", result["frames"], "frames")
    data = json.dumps(result, ensure_ascii=False, indent=2)
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        with args.out.open("x", encoding="utf-8") as f:
            f.write(data + "\n")
        print(args.out, result["seconds"], "s", result["frames"], "frames")
    elif not args.video:
        print(data)

if __name__ == "__main__":
    main()
