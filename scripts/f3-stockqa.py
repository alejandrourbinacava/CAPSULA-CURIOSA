# f3-stockqa: hojas de contacto del material real de un episodio (un fotograma por clip/foto + su consulta) para revisarlo a ojo.
# Uso: python scripts/f3-stockqa.py episodes/<slug>  → out/f3qa/<slug>_stock_NN.jpg
import sys, os, json, subprocess, textwrap
from PIL import Image, ImageDraw, ImageFont
d = sys.argv[1].rstrip("/\\"); slug = os.path.basename(d)
stock = json.load(open(os.path.join(d, "f3", "stock.json"), encoding="utf8"))
items = sorted(stock.items(), key=lambda kv: kv[0])
os.makedirs("out/f3qa/_tmp", exist_ok=True)
W, H, C, R = 384, 216, 5, 5
try: font = ImageFont.truetype("arial.ttf", 15)
except Exception: font = ImageFont.load_default()
sheets = []
for n in range(0, len(items), C * R):
    sheet = Image.new("RGB", (W * C, (H + 40) * R), "#222"); dr = ImageDraw.Draw(sheet)
    for j, (k, s) in enumerate(items[n:n + C * R]):
        src = os.path.join("public", s["file"]); x, y = (j % C) * W, (j // C) * (H + 40)
        try:
            if s["kind"] == "video":
                tmp = f"out/f3qa/_tmp/{s['id']}.jpg"
                if not os.path.exists(tmp): subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "1.5", "-i", src, "-frames:v", "1", "-vf", "scale=384:-1", tmp], check=True)
                im = Image.open(tmp)
            else: im = Image.open(src)
            im = im.convert("RGB"); im.thumbnail((W, H)); sheet.paste(im, (x, y))
        except Exception as e: dr.text((x + 5, y + 5), "ERROR " + str(e)[:40], fill="red", font=font)
        dr.text((x + 4, y + H + 2), f"{n + j}. {'🎬' if s['kind']=='video' else '📷'} {k[2:][:44]}", fill="yellow" if s["kind"] == "video" else "white", font=font)
        dr.text((x + 4, y + H + 20), s["id"], fill="#aaa", font=font)
    out = f"out/f3qa/{slug}_stock_{n // (C * R):02d}.jpg"; sheet.save(out, quality=80); sheets.append(out)
print("\n".join(sheets))
