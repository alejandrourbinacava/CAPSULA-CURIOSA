# f3-stickqa: hoja de contacto de las pegatinas k_* de un episodio. Uso: python scripts/f3-stickqa.py episodes/<slug> → out/f3qa/<slug>_stickers.jpg
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont
d = sys.argv[1].rstrip("/\\"); slug = os.path.basename(d)
fs = sorted(glob.glob(f"public/f2lib/{slug}/k_*.webp")); W = 240; C = 8; R = (len(fs) + C - 1) // C
try: font = ImageFont.truetype("arial.ttf", 14)
except Exception: font = ImageFont.load_default()
sheet = Image.new("RGB", (W * C, (W + 22) * max(R, 1)), "#bbb"); dr = ImageDraw.Draw(sheet)
for i, f in enumerate(fs):
    im = Image.open(f).convert("RGBA"); im.thumbnail((W - 8, W - 8)); bg = Image.new("RGBA", (W - 8, W - 8), "white"); bg.alpha_composite(im, ((W - 8 - im.width) // 2, (W - 8 - im.height) // 2))
    x, y = (i % C) * W, (i // C) * (W + 22); sheet.paste(bg.convert("RGB"), (x + 4, y + 4)); dr.text((x + 6, y + W), os.path.basename(f)[2:-5], fill="black", font=font)
os.makedirs("out/f3qa", exist_ok=True); out = f"out/f3qa/{slug}_stickers.jpg"; sheet.save(out, quality=85); print(out)
