"""Pasa un PNG de 256×256 del logo a icono.o, el recurso que lleva el .exe. Uso: python icono.py logo.png (necesita Pillow)."""
import io, os, struct, sys
from PIL import Image

png = Image.open(sys.argv[1]).convert('RGBA'); assert png.size == (256, 256)
fotos = []
for t in (16, 24, 32, 48, 64, 256):
    b = io.BytesIO(); png.resize((t, t), Image.LANCZOS).save(b, 'PNG'); fotos.append((t, b.getvalue()))
grupo = struct.pack('<HHH', 0, 1, len(fotos)) + b''.join(struct.pack('<BBBBHHIH', t % 256, t % 256, 0, 0, 1, 32, len(d), i + 1) for i, (t, d) in enumerate(fotos))
# Árbol de recursos: tipo (3 icono, 14 grupo), número e idioma.
arbol = {3: {i + 1: d for i, (_, d) in enumerate(fotos)}, 14: {1: grupo}}
n = len(fotos) + 1
dir_ = lambda k: struct.pack('<IIHHHH', 0, 0, 0, 0, 0, k)
nivel2 = 16 + 8 * len(arbol); nivel3 = nivel2 + sum(16 + 8 * len(v) for v in arbol.values()); fichas = nivel3 + 24 * n; datos = fichas + 16 * n
raiz, dos, tres, fic, cuerpo, reubica, p2, k = dir_(len(arbol)), b'', b'', b'', b'', [], nivel2, 0
for tipo, v in arbol.items():
    raiz += struct.pack('<II', tipo, 0x80000000 | p2); p2 += 16 + 8 * len(v); dos += dir_(len(v))
    for num, d in v.items():
        dos += struct.pack('<II', num, 0x80000000 | (nivel3 + 24 * k)); tres += dir_(1) + struct.pack('<II', 0, fichas + 16 * k)
        reubica.append(fichas + 16 * k); fic += struct.pack('<IIII', datos + len(cuerpo), len(d), 0, 0); cuerpo += d + bytes(-len(d) % 8); k += 1
sec = raiz + dos + tres + fic + cuerpo
rel = b''.join(struct.pack('<IIH', r, 0, 3) for r in reubica)  # ADDR32NB: dirección relativa a la imagen
cab = struct.pack('<HHIIIHH', 0x8664, 1, 0, 60 + len(sec) + len(rel), 1, 0, 0) + struct.pack('<8sIIIIIIHHI', b'.rsrc', 0, 0, len(sec), 60, 60 + len(sec), 0, len(rel) // 10, 0, 0x40300040)
sim = struct.pack('<8sIhHBB', b'.rsrc', 0, 1, 0, 3, 0) + struct.pack('<I', 4)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icono.o'), 'wb').write(cab + sec + rel + sim)
