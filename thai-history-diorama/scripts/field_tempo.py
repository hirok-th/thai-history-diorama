"""Apply the series tempo to a single isolated dry audio take before assembly."""
import argparse
import json
import subprocess
import wave
from pathlib import Path

PROFILE = Path(__file__).resolve().parents[1] / "assets" / "korea-v3.json"
CFG = json.loads(PROFILE.read_text(encoding="utf-8-sig"))
TEMPO = CFG["style"]["tempo"]
RATE = CFG["audio"]["sample_rate"]


def note(path):
    return path.with_suffix(path.suffix + ".tempo.json")


def prepare(source, target, role):
    """Return actual included sample count. Never process an already tagged output twice."""
    if role not in ("narrator", "characters", "effects", "music"):
        raise ValueError("Use one isolated audio role per file")
    if not source.is_file() or target.suffix.lower() != ".wav":
        raise ValueError("Supply an input file and a new WAV path")
    if note(source).exists():
        raise ValueError("Already processed. Reuse this take at normal playback speed.")
    if target.exists() or note(target).exists():
        raise ValueError("Choose an unused output name")
    streams = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "stream=codec_type",
        "-of", "json", str(source.resolve())]))["streams"]
    if [s.get("codec_type") for s in streams] != ["audio"]:
        raise ValueError("Expected a single isolated audio track, without video")
    speed = float(TEMPO[role])
    target.parent.mkdir(exist_ok=True, parents=True)
    cmd = ["ffmpeg", "-v", "error", "-nostdin", "-n", "-i", str(source.resolve()), "-map", "0:a:0"]
    if speed != 1:
        cmd += ["-af", f"atempo={speed:.6f}"]
    subprocess.run(cmd + ["-ar", str(RATE), "-c:a", "pcm_s16le", str(target.resolve())], check=True)
    with wave.open(str(target), "rb") as audio:
        frames = audio.getnframes()
        if audio.getframerate() != RATE or frames == 0:
            raise ValueError("Empty or invalid take")
    info = dict(take=target.name, role=role, applied_tempo=speed,
                sample_rate=RATE, samples_per_channel=frames,
                duration_s=frames / RATE, local_cue_scale=1.0 / speed,
                playback_rate=1.0)
    with note(target).open("x", encoding="utf8") as f:
        json.dump(info, f, ensure_ascii=False, indent=2)
    return info


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("role", choices=("narrator", "characters", "effects", "music"))
    cli.add_argument("source", type=Path, help="Dry take only. Never supply a mixed score.")
    cli.add_argument("target", type=Path, help="New WAV file")
    args = cli.parse_args()
    try:
        print(json.dumps(prepare(args.source, args.target, args.role), ensure_ascii=False))
    except (ValueError, subprocess.CalledProcessError) as e:
        cli.error(str(e))
