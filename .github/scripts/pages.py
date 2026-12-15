"""Apacheta · una página liviana por ruta (r/<id>.html) y por parque (parque/<id>.html).

WhatsApp, Telegram y las redes no ejecutan la app al armar la vista previa de un enlace: leen las
etiquetas <meta> de la página. Con esto, un enlace compartido muestra la foto y el nombre de la
ruta en vez del logo genérico. Quien abre el enlace pasa directo a la ficha dentro de la app.
Corre en cada publicación (GitHub Actions); los archivos no se guardan en el repositorio.
"""
import html
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from weather import ROOT, load_trails  # noqa: E402

DIFF = [None, "Fácil", "Moderado", "Difícil", "Experto"]
TYPE = {"out": "ida y vuelta", "loop": "circuito"}


def load_parks():
    with open(os.path.join(ROOT, "data", "parks.js"), encoding="utf-8") as f:
        src = f.read()
    return json.loads(src[src.index("{", src.index("PARKS_DATA")):src.rindex("}") + 1])["parks"]


def km(x):
    return (f"{x:.1f}".replace(".", ",") if x < 100 else str(round(x))) + " km"


def cut(s, n=170):
    s = " ".join((s or "").split())
    return s if len(s) <= n else s[:n].rsplit(" ", 1)[0] + "…"


def page(base, path, target, title, desc, photos):
    ph = photos[0] if photos else None
    img = ph["u"] if ph else base + "/icons/og.png"
    if ph:  # las fotos son CC: el crédito va en la vista previa
        desc += f" Foto: {ph.get('a', 'Wikimedia Commons')}, {ph.get('l', 'CC')}."
    e = lambda s: html.escape(s, quote=True)  # noqa: E731
    url = f"{base}/{path}"
    return f"""<!DOCTYPE html>
<html lang="es-CL"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)} · Apacheta</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{e(url)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Apacheta">
<meta property="og:locale" content="es_CL"><meta property="og:url" content="{e(url)}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{e(img)}"><meta property="og:image:alt" content="{e(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#e64980"><link rel="icon" href="../icons/logo.svg">
<script>location.replace({json.dumps('../' + target)})</script>
</head><body style="font:16px system-ui;padding:24px">
<p><a href="{e('../' + target)}">Abrir {e(title)} en Apacheta</a></p>
</body></html>
"""


def write(rel, text):
    p = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def main():
    base = os.environ.get("PAGES_URL", "https://pokosho.github.io").rstrip("/")
    T, P = load_trails(), load_parks()
    for t in T:
        stats = [km(t["km"]) + (" " + TYPE[t["type"]] if t.get("type") in TYPE else ""),
                 f"+{t['gain']} m" if t.get("gain") else "", DIFF[t["diff"]], f"{t['comuna']}, {t['region']}"]
        desc = " · ".join(s for s in stats if s) + ". " + cut(t.get("desc"))
        write(f"r/{t['id']}.html", page(base, f"r/{t['id']}", f"#/ruta/{t['id']}", t["name"], desc, t.get("photos")))
    for p in P:
        desc = f"{p['comuna'].split(' · ')[0]}, {p['region']}. " + cut(p.get("desc"))
        write(f"parque/{p['id']}.html", page(base, f"parque/{p['id']}", f"#/parque/{p['id']}", p["name"], desc, p.get("photos")))
    # autocomprobación: una página por ruta y por parque, cada una con su foto o la imagen de respaldo
    n = sum(len(os.listdir(os.path.join(ROOT, d))) for d in ("r", "parque"))
    assert n == len(T) + len(P), (n, len(T), len(P))
    print(f"{len(T)} rutas y {len(P)} parques con página para compartir")


if __name__ == "__main__":
    main()
