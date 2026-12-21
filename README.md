# จิ๋วเล่าโลก | GLOBAL TALES

สกิล **thai-history-diorama** สำหรับ Codex และ Claude Code ใช้ต้นแบบ **Korea V3** ที่อนุมัติเมื่อ 15 ธันวาคม 2569

## ตัวอย่างผลงานจากช่อง GLOBAL TALES

**สงครามเกาหลีจบจริงหรือ? ทำไมเซ็นตอนสิบโมง แต่ยังรบถึงสี่ทุ่ม**

[![ดูตัวอย่างสงครามเกาหลีบน YouTube ตั้งแต่วินาทีที่ 20](https://i.ytimg.com/vi/yBUhCBjD3mM/maxresdefault.jpg)](https://www.youtube.com/watch?v=yBUhCBjD3mM&t=20s)

[▶ ดูตั้งแต่วินาทีที่ 20](https://www.youtube.com/watch?v=yBUhCBjD3mM&t=20s) · [ดูตั้งแต่ต้นคลิป](https://www.youtube.com/watch?v=yBUhCBjD3mM)

## เริ่มใช้งาน

เปิดโฟลเดอร์รากของคลังนี้เป็นโปรเจกต์เพื่อให้ Codex อ่าน [AGENTS.md](AGENTS.md) หรือให้ Claude Code อ่าน [CLAUDE.md](CLAUDE.md) ได้เอง อ่าน [ความจำล่าสุด](MEMORY.md) สำหรับข้อกำหนดภาพ เสียง และการส่งงาน

หากต้องการให้ชื่อสกิลปรากฏในเมนู ให้คัดลอกโฟลเดอร์ [thai-history-diorama](thai-history-diorama/) ทั้งชุดไปยังตำแหน่งของระบบที่ใช้ แล้วเปิดเซสชันใหม่ หากมีสำเนาเดิมอยู่ ให้เก็บสำเนานั้นแยกก่อนเพื่อป้องกันไฟล์ต่างรุ่นปะปนกัน

| ระบบ | โฟลเดอร์สกิลหลังติดตั้ง |
|---|---|
| Codex | `~/.agents/skills/thai-history-diorama/` |
| Claude Code | `~/.claude/skills/thai-history-diorama/` |

## ไฟล์ที่ใช้

- [คำสั่งของสกิล](thai-history-diorama/SKILL.md) และ [โปรไฟล์ Korea V3](thai-history-diorama/assets/korea-v3.json)
- [คู่มือกำกับ](thai-history-diorama/references/korea-v3.md) และ [แหล่งอ้างอิง](thai-history-diorama/references/sources.md)
- [ตัวอย่าง 5 นาที](thai-history-diorama/assets/korea-v3/sample.mp4) และ [ซับไทย](thai-history-diorama/assets/korea-v3/sample.th.srt) ใช้สำเนา 720p นี้เมื่อไม่มีไฟล์ต้นฉบับในโฟลเดอร์ `korea/v3/publish` บนเครื่อง
- [สคริปต์ช่วยวางแผน ตรวจช็อต ทำเสียง และจัดชุดส่งงาน](thai-history-diorama/scripts/)

คลังนี้สำรองสกิลและความจำของโปรเจกต์ วิดีโอตอนเต็ม ไฟล์งานระหว่างผลิต และข้อมูลเข้าสู่ระบบแยกเก็บไว้ในเครื่อง

## เตรียมเครื่องสำหรับผลิตคลิป

ใช้ Python 3 พร้อม NumPy, FFmpeg และ FFprobe, Node.js พร้อม `@napi-rs/canvas` และบัญชี ElevenLabs ที่มีสิทธิ์ใช้เสียงตามโปรไฟล์ ตั้งค่ากุญแจ API บนเครื่องเท่านั้น ฟอนต์ Mali อยู่ในสกิลแล้ว ส่วนลายน้ำใช้ไฟล์ `Kanit-ExtraBold.ttf` ที่ติดตั้งในเครื่อง หรือกำหนดตัวแปร `THAI_FONTS` ให้ชี้ไปยังโฟลเดอร์ที่มีไฟล์นี้

ทดสอบการสร้างแผนจากโฟลเดอร์รากของคลังได้โดยไม่เรียกบริการเสียง

```sh
python thai-history-diorama/scripts/episode.py "สงครามเกาหลี" --preview --out plan.json
```

คำสั่งนี้สร้างแผน 5 นาที ขั้นตอนกำกับและเรนเดอร์ให้อ่านตามคู่มือในสกิล

## วิธีเรียกใช้สกิล

- Codex ใช้ `$thai-history-diorama สร้างคลิปเรื่อง [ชื่อเรื่อง]`
- Claude Code ใช้ `/thai-history-diorama สร้างคลิปเรื่อง [ชื่อเรื่อง]`
- ตอนเต็มเริ่มต้น **25 นาที** ถ้าต้องการเปลี่ยน ให้เติม `ความยาว 10 นาที` หรือระบุเวลาอื่นในคำสั่ง
