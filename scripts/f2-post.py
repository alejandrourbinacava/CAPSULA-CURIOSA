# f2-post.py <in.png> <out.webp> <transparente 1|0>
#   1: fondo blanco -> transparente (desde los bordes), recorte al contenido, máx. 1100 px, WebP con alfa
#   0: círculo: cuadrado tal cual, 900 px, WebP
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
src, dst, tr = sys.argv[1], sys.argv[2], sys.argv[3] == "1"
im = Image.open(src).convert("RGB")
if not tr:
    im.resize((900, 900), Image.LANCZOS).save(dst, "WEBP", quality=88, method=5); sys.exit(0)
w, h = im.size; mark = (255, 0, 255); m = im.copy()
for pt in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
    p = m.getpixel(pt)
    if p != mark and min(p) >= 225:
        ImageDraw.floodfill(m, pt, mark, thresh=26)
bg = ImageChops.difference(m, Image.new("RGB", (w, h), mark)).convert("L").point(lambda v: 255 if v == 0 else 0).filter(ImageFilter.MaxFilter(3))
alpha = bg.point(lambda v: 0 if v else 255).filter(ImageFilter.GaussianBlur(0.6))
out = im.convert("RGBA"); out.putalpha(alpha)
bb = out.split()[3].point(lambda v: 255 if v > 20 else 0).getbbox() or (0, 0, w, h)
pad = 10; out = out.crop((max(0, bb[0] - pad), max(0, bb[1] - pad), min(w, bb[2] + pad), min(h, bb[3] + pad)))
s = min(1.0, 1100 / max(out.size)); out = out.resize((int(out.width * s), int(out.height * s)), Image.LANCZOS) if s < 1 else out
out.save(dst, "WEBP", quality=90, method=5)
