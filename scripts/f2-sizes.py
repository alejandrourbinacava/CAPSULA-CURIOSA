# f2-sizes.py <carpeta> -> JSON {fichero: [ancho, alto]} de las imágenes webp/png
import sys, os, json
from PIL import Image
d = sys.argv[1]; out = {}
for f in os.listdir(d):
    if f.lower().endswith((".webp", ".png")):
        with Image.open(os.path.join(d, f)) as im: out[f] = list(im.size)
print(json.dumps(out))
