"""Prepare a local GLOBAL TALES package from finished media. Does not post or generate media."""
import argparse
import hashlib
import json
import subprocess
import sys
from html import escape
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED

sys.dont_write_bytecode = True
from episode import cfg, check_video, release

channels = release["platforms"]
fields = {
    "title": "หัวข้อแนะนำ", "alternate_title": "หัวข้อสำรอง",
    "caption": "แคปชัน / คำอธิบาย", "hashtags": "แฮชแท็ก",
    "tags": "แท็ก", "keywords": "คีย์เวิร์ด", "pinned_comment": "คำถามปักหมุด"
}
lists = {"hashtags", "tags", "keywords"}


def template():
    return {k: {f: [] if f in lists else "" for f in release["copy_fields"]} for k in channels}


def read_posts(path):
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(data, dict):
        raise ValueError("Expected an object with four platform keys")
    for k in channels:
        post = data.get(k)
        if not isinstance(post, dict):
            raise ValueError("Missing platform " + k)
        for f in release["copy_fields"]:
            value = post.get(f)
            if f in lists:
                if not isinstance(value, list) or not value or not all(isinstance(v, str) and v.strip() for v in value):
                    raise ValueError(f"{k}.{f} needs a list of non-empty strings")
                post[f] = [v.strip() for v in value]
            elif not isinstance(value, str) or not value.strip():
                raise ValueError(f"Missing {k}.{f}")
            else:
                post[f] = value.strip()
        if any(not h.startswith("#") or len(h) < 2 or len(h.split()) != 1 for h in post["hashtags"]):
            raise ValueError(f"{k}.hashtags needs one hashtag per item")
    if len({data[k]["caption"] for k in channels}) != len(channels):
        raise ValueError("Write a different caption for each platform")
    return data


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1048576), b""):
            h.update(chunk)
    return h.digest()


def probe(path):
    result = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0",
                                      "-show_streams", "-of", "json", str(path)])
    streams = json.loads(result)["streams"]
    if not streams:
        raise ValueError("No video or image in " + str(path))
    return streams[0]


def check_media(folder, seconds):
    seen = set()
    durations = {}
    srt = (folder / "full.srt").read_text(encoding="utf-8-sig")
    if "-->" not in srt:
        raise ValueError("Expected a timed Thai subtitle file full.srt")
    for k, details in channels.items():
        size = release["watermark"][details["layout"]]
        video, cover = (folder / details[f] for f in ("video", "cover"))
        for path in (video, cover):
            key = digest(path)
            if key in seen:
                raise ValueError("Duplicate file " + path.name)
            seen.add(key)
        img = probe(cover)
        if img["codec_name"] != "mjpeg" or any(img[t] != size[t] for t in ("width", "height")):
            raise ValueError(f'{cover.name} must be a {size["width"]} x {size["height"]} JPEG')
        spec = dict(cfg["video"], width=size["width"], height=size["height"])
        frames = int(probe(video)["nb_frames"])
        if k == "youtube":
            frames = seconds * spec["fps"]
        elif frames <= release["opening_cover_seconds"] * spec["fps"]:
            raise ValueError("Only opening frame in " + video.name)
        duration = frames / spec["fps"]
        check_video(video, dict(video=spec, audio=cfg["audio"], frames=frames, seconds=duration))
        durations[k] = duration
    return durations


def materials(posts, durations):
    text, blocks = [], []
    for k, item in channels.items():
        heading = item["name"] + " · " + f"{durations[k]:.1f} วินาที"
        text.append(heading)
        blocks.append(f'<article><div><a href="{item["cover"]}"><img alt="{item["name"]}" src="{item["cover"]}"></a>'
                      f'<a href="{item["video"]}">ดูคลิป</a> · <a href="{item["cover"]}" download>บันทึกปก</a></div><section><h2>{heading}</h2>')
        post = posts[k]
        for f, title in fields.items():
            value = post[f]
            if f in lists:
                value = (" " if f == "hashtags" else ", ").join(value)
            if f == "caption" and k == "youtube":
                title = "คำอธิบาย YouTube"
            text.append(title + "\n" + value)
            blocks.append(f'<h3>{title} <button type="button">คัดลอก</button></h3><p>{escape(value)}</p>')
        blocks.append('</section></article>')
    html = """<!doctype html><html lang="th"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>GLOBAL TALES • ข้อความพร้อมโพสต์</title>
<style>
body{background:#0a1220;color:#fff5df;max-width:1080px;margin:auto;padding:24px;font:17px/1.6 Kanit,Tahoma,sans-serif}
article{display:grid;grid-template-columns:32% 1fr;gap:4%;border-top:1px solid #916837;padding:28px 0}
a,h3{color:#ffcf7f}img{display:block;width:100%;margin-bottom:12px}h2,h3,p{margin:0 0 12px}
p{white-space:pre-wrap;overflow-wrap:anywhere}button{float:right;color:#10141c;background:#ffda92;border:0;padding:6px 12px;cursor:pointer}
@media(max-width:700px){article{display:block}img{max-width:300px}h2{margin-top:18px}}
</style><h1>GLOBAL TALES</h1><a href="posts-th.txt" download>ดาวน์โหลดข้อความทุกช่องทาง</a>
""" + "\n".join(blocks) + """
<script>
for(const b of document.querySelectorAll('button'))b.onclick=async()=>{
 const p=b.parentElement.nextElementSibling
 try{await navigator.clipboard.writeText(p.textContent);b.textContent='คัดลอกแล้ว'}
 catch{const r=document.createRange();r.selectNodeContents(p);const s=window.getSelection();s.removeAllRanges();s.addRange(r);b.textContent='เลือกไว้ให้แล้ว'}
 setTimeout(()=>b.textContent='คัดลอก',1800)
}
</script></html>"""
    return "\n\n".join(text) + "\n", html


def build(folder, posts, durations):
    txt, html, light, full = release["artifacts"]
    paths = [folder / n for n in (txt, html, light, full)]
    for p in paths:
        if p.exists():
            raise ValueError(f"Existing {p.name}. Save a new revision in a fresh folder")
    plain, page = materials(posts, durations)
    paths[0].write_text(plain, encoding="utf-8-sig")
    paths[1].write_text(page, encoding="utf-8")
    covers = [v["cover"] for v in channels.values()]
    videos = [v["video"] for v in channels.values()]
    for archive, files in [(paths[2], covers + [txt]), (paths[3], covers + videos + [txt, html, "full.srt"])]:
        with ZipFile(archive, "x", compression=ZIP_STORED) as z:
            for name in files:
                z.write(folder / name, name)
        with ZipFile(archive) as z:
            if z.testzip() or set(z.namelist()) != set(files):
                raise ValueError(f"Invalid archive {archive.name}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--seconds", type=int, default=cfg["default_seconds"])
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument("--init", action="store_true", help="Create a new posts.json to complete")
    actions.add_argument("--pack", action="store_true", help="Check media and copy, then build the kit")
    args = parser.parse_args()
    path = args.folder / "posts.json"
    try:
        if args.init:
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open("x", encoding="utf-8") as out:
                json.dump(template(), out, ensure_ascii=False, indent=2)
            print(path)
            return
        posts = read_posts(path)
        durations = check_media(args.folder, args.seconds)
        print("Media and text fields checked", durations)
        if args.pack:
            build(args.folder, posts, durations)
            print("Created", *release["artifacts"])
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as e:
        parser.error(str(e))


if __name__ == "__main__":
    main()
