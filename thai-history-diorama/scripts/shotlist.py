"""Turn any number of timed Thai story beats into an editing CSV and SRT. Offline."""
import argparse
import csv
import json
import math
from pathlib import Path

FIELDS = ["scene", "speaker", "voice", "basis", "visual", "motion", "light", "sound", "source"]

FIELD_COLUMNS = ["staging", "era", "place", "cast", "action", "reaction", "props"]


def validate_field(row, number):
    """Check that planning fields are present. The rendered action needs human review."""
    required = ["visual", "motion", "light", "sound", "basis"] + FIELD_COLUMNS[:-1]
    if row.get("staging") == "battlefield":
        required += ["props"]
    if row.get("staging") == "map":
        required += ["source"]
    missing = [key for key in required
               if not isinstance(row.get(key), str) or not row[key].strip()]
    if missing:
        raise ValueError(f"Scene {number} needs {', '.join(missing)}")
    if row["staging"] not in {"scene", "battlefield", "aftermath", "map"}:
        raise ValueError(f"Scene {number} needs scene, battlefield, map or aftermath staging")
    if not isinstance(row.get("cues"), list):
        raise ValueError(f"Scene {number} needs timed cues, or [] for unvoiced action")
    if row["action"].strip() == row["reaction"].strip():
        raise ValueError(f"Scene {number} needs a distinct visible consequence")
    if row["motion"].strip().lower() in {"pan", "zoom", "still", "static", "ภาพนิ่ง", "แพน", "ซูม", "กล้องเคลื่อนเข้าหาจุดเน้น"}:
        raise ValueError(f"Scene {number} needs character motion, not only camera movement")


def stamp(ms):
    sec, ms = divmod(ms, 1000)
    hours, sec = divmod(sec, 3600)
    minutes, sec = divmod(sec, 60)
    return f"{hours:02}:{minutes:02}:{sec:02},{ms:03}"

def millis(x):
    if not isinstance(x, (int, float)) or not math.isfinite(x):
        raise ValueError("Time must be a finite number in seconds")
    return round(x * 1000)

def safe_cell(value):
    s = str(value)
    return "'" + s if s.lstrip().startswith(("=", "+", "-", "@")) else s

def build(rows, field=True):
    fields = FIELDS + FIELD_COLUMNS if field else FIELDS
    if not isinstance(rows, list) or not rows:
        raise ValueError("Expected a nonempty JSON array")
    table, srt, end, idx = [], [], 0, 0
    for n, r in enumerate(rows, 1):
        a, b = millis(r["start"]), millis(r["end"])
        if a < end or a >= b:
            raise ValueError(f"Scene {n} overlaps or has invalid duration")
        if not all(isinstance(r.get(k), str) and r[k].strip() for k in FIELDS[:3]):
            raise ValueError(f"Scene {n} needs scene, speaker, voice")
        if field:
            validate_field(r, n)
            if a != end:
                raise ValueError(f"Scene {n} leaves part of the timeline without action")
        table.append([n, stamp(a), stamp(b)] + [safe_cell(r.get(k, "")) for k in fields])
        if "cues" in r:
            cues = [(millis(x), millis(y), s) for x, y, s in r["cues"]]
        else:
            phrases = r["sub"]
            if not isinstance(phrases, list) or not phrases:
                raise ValueError(f"Scene {n} needs a non-empty sub array")
            marks = [round(a + i*(b-a)/len(phrases)) for i in range(len(phrases)+1)]
            cues = list(zip(marks, marks[1:], phrases))
        prev = a
        for x, y, s in cues:
            if not prev <= x < y <= b or not isinstance(s, str) or not s.strip():
                raise ValueError(f"Scene {n} has an empty, overlapping or out-of-range cue")
            idx += 1
            srt.append(f"{idx}\n{stamp(x)} --> {stamp(y)}\n{s.strip()}\n\n")
            prev = y
        end = b
    return table, "".join(srt)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("timeline", type=Path)
    p.add_argument("out", type=Path)
    p.add_argument("--field", action="store_true", default=True,
                   help="Require a continuous timeline of performed scenes and timed cues")
    args = p.parse_args()
    table, srt = build(json.loads(args.timeline.read_text(encoding="utf-8-sig")), field=args.field)
    args.out.mkdir(parents=True, exist_ok=True)
    csvfile, subtitles = args.out/"shots.csv", args.out/"captions.th.srt"
    if csvfile.exists() or subtitles.exists():
        p.error("Select a fresh output directory to preserve previous edits")
    with csvfile.open("x", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["#", "in", "out"] + FIELDS + (FIELD_COLUMNS if args.field else []))
        w.writerows(table)
    subtitles.write_text(srt, encoding="utf-8")
    print(f"{len(table)} scenes, ending at {table[-1][2]}")

if __name__ == "__main__":
    main()
