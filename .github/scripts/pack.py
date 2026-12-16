"""Huella · achica data/trails.js antes de publicar (solo en GitHub Actions; nunca se guarda en el repositorio).

- Cada línea (lat, lon, altura, lat, lon, altura…) pasa a polyline de Google con 3 valores por punto:
  lat y lon ×1e5 y altura en metros, como diferencias con el punto anterior. Sin pérdida: los datos ya
  vienen con 5 decimales y alturas enteras. app.js la desempaqueta con unpack().
- Las fotos pierden el sufijo de seguimiento ?utm_… que agrega la API de Commons.
Baja el archivo comprimido ~25 % (313 → 236 KB), lo que más pesa al abrir la app con datos móviles.
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from weather import ROOT  # noqa: E402

UTM = re.compile(r"\?utm_source=commons\.wikimedia\.org&utm_campaign=imageinfo&utm_content=thumbnail")


def enc(vals):
    out = []
    for v in vals:
        v = ~(v << 1) if v < 0 else v << 1
        while v >= 0x20:
            out.append(chr((0x20 | (v & 0x1F)) + 63))
            v >>= 5
        out.append(chr(v + 63))
    return "".join(out)


def dec(s):  # igual que unpack() en app.js; solo para la autocomprobación
    out, acc, i, n = [], [0, 0, 0], 0, 0
    while i < len(s):
        r = sh = 0
        while True:
            b = ord(s[i]) - 63
            i += 1
            r |= (b & 31) << sh
            sh += 5
            if b < 32:
                break
        acc[n % 3] += ~(r >> 1) if r & 1 else r >> 1
        out.append(acc[n % 3] / 1e5 if n % 3 < 2 else acc[2])
        n += 1
    return out


def pack(line):
    prev, vals = [0, 0, 0], []
    for k in range(0, len(line), 3):
        cur = [round(line[k] * 1e5), round(line[k + 1] * 1e5), round(line[k + 2])]
        vals += [c - p for c, p in zip(cur, prev)]
        prev = cur
    return enc(vals)


def main():
    # un PNG pasado por un limpiador de saltos de línea pierde su firma y el iPhone no muestra el ícono
    for f in sorted(os.listdir(os.path.join(ROOT, "icons"))):
        if f.endswith(".png"):
            with open(os.path.join(ROOT, "icons", f), "rb") as fh:
                assert fh.read(8) == b"\x89PNG\r\n\x1a\n", f"ícono dañado: icons/{f}"
    path = os.path.join(ROOT, "data", "trails.js")
    with open(path, encoding="utf-8") as f:
        src = f.read()
    i0, i1 = src.index("{", src.index("RUTAS_DATA")), src.rindex("}") + 1
    data = json.loads(src[i0:i1])
    for t in data["trails"]:
        if isinstance(t["line"], str):
            continue  # ya empaquetada
        packed = pack(t["line"])
        back = dec(packed)  # autocomprobación: sin pérdida, punto por punto
        assert len(back) == len(t["line"]) and all(abs(a - b) < 1e-9 for a, b in zip(back, t["line"])), t["id"]
        t["line"] = packed
    out = src[:i0] + UTM.sub("", json.dumps(data, ensure_ascii=False, separators=(",", ":"))) + src[i1:]
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(out)
    print(f"trails.js: {len(src.encode()) // 1024} KB → {len(out.encode()) // 1024} KB")


if __name__ == "__main__":
    main()
