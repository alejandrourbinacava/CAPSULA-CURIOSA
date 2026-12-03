# f2-grid.py episodes/<slug> : a partir de f2.json y de los círculos generados (public/f2lib/<slug>/circle_XX.webp) crea
#   · miniatura 1280x720 (episodes/<slug>/miniatura.jpg) y su versión de móvil 320x180 (miniatura_320.png)
#   · cuadrícula a pantalla completa 1920x1080 (grid.webp) y una por punto con su círculo marcado (grid_hiXX.webp)
#   · centros de los círculos (grid_centers.json) para el zoom del vídeo
import sys, os, json
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
ep = sys.argv[1].rstrip("/\\"); slug = os.path.basename(ep)
plan = json.load(open(os.path.join(ep, "f2.json"), encoding="utf8"))
LIB = os.path.join("public", "f2lib", slug)
RED, INK, GREY = (238, 43, 55), (17, 17, 17), (150, 150, 150)
labels = [p["etiqueta"] for p in plan["puntos"]]
circles = [Image.open(os.path.join(LIB, f"circle_{k+1:02d}.webp")).convert("RGB") for k in range(len(labels))]
BLACK = "C:/Windows/Fonts/ariblk.ttf" if os.path.exists("C:/Windows/Fonts/ariblk.ttf") else "/usr/share/fonts/truetype/msttcorefonts/Arial_Black.ttf"
ROUND = "C:/Windows/Fonts/seguibl.ttf" if os.path.exists("C:/Windows/Fonts/seguibl.ttf") else BLACK

def render(W, H, hi=-1):
    S = W / 1280; img = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(img)
    t1, t2 = plan["mini"]["negro"].upper() + " ", plan["mini"]["rojo"].upper(); size = int(120 * S)
    while True:
        f = ImageFont.truetype(BLACK, size); w = d.textlength(t1, font=f) + d.textlength(t2, font=f); bb = f.getbbox("SH")
        if w <= W - 30 * S and (bb[3] - bb[1]) <= 0.15 * H: break
        size -= 2
    TH = int(0.16 * H); x = (W - w) / 2; ty = (TH - (bb[3] - bb[1])) / 2 - bb[1] + 4 * S
    d.text((x, ty), t1, font=f, fill=INK); d.text((x + d.textlength(t1, font=f), ty), t2, font=f, fill=RED)
    GAP = int(8 * S); M = int(10 * S); D = int((W - 2 * M - 4 * GAP) / 5); LF = ImageFont.truetype(ROUND, int(27 * S)); LH = int(34 * S)
    rows = [TH + int(4 * S), TH + int(4 * S) + D + LH + int(6 * S)]; centers = []
    for k, sc in enumerate(circles):
        r, c = divmod(k, 5); cx = M + c * (D + GAP); cy = rows[r]; centers.append([cx + D / 2, cy + D / 2])
        Z = int(D * 1.04); s2 = sc.resize((Z, Z), Image.LANCZOS); off = (Z - D) // 2; s2 = s2.crop((off, off - int(D * 0.03), off + D, off + D - int(D * 0.03)))
        if hi >= 0 and k != hi: s2 = ImageEnhance.Color(ImageEnhance.Brightness(s2).enhance(0.75)).enhance(0.35)
        m = Image.new("L", (D * 4, D * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, D * 4 - 1, D * 4 - 1), fill=255); m = m.resize((D, D), Image.LANCZOS)
        img.paste(s2, (cx, cy), m)
        ring = Image.new("RGBA", (D * 4, D * 4), (0, 0, 0, 0)); col = (238, 43, 55, 255) if k == hi else (17, 17, 17, 255)
        ImageDraw.Draw(ring).ellipse((2, 2, D * 4 - 3, D * 4 - 3), outline=col, width=int((14 if k == hi else 5) * S) * 4); ring = ring.resize((D, D), Image.LANCZOS); img.paste(ring, (cx, cy), ring)
        lw = d.textlength(labels[k], font=LF); fill = RED if k == hi else (INK if hi < 0 else GREY)
        d.text((cx + (D - lw) / 2, cy + D + 1), labels[k], font=LF, fill=fill)
    return img, centers

thumb, _ = render(1280, 720)
thumb.save(os.path.join(ep, "miniatura.jpg"), quality=93); thumb.resize((320, 180), Image.LANCZOS).save(os.path.join(ep, "miniatura_320.png"))
g, centers = render(1920, 1080); g.save(os.path.join(LIB, "grid.webp"), "WEBP", quality=92)
for k in range(1, len(labels)):
    gh, _ = render(1920, 1080, k); gh.save(os.path.join(LIB, f"grid_hi{k+1:02d}.webp"), "WEBP", quality=92)
json.dump(centers, open(os.path.join(LIB, "grid_centers.json"), "w"))
print("f2-grid", slug, "ok")
