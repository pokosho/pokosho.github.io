"""Apacheta · descarga el pronóstico de 7 días para todas las rutas y lo deja en data/weather.json.

Lo ejecuta GitHub Actions cada 30 minutos (ver .github/workflows/publicar.yml), así el clima
se mantiene al día aunque nadie tenga la app abierta. La app usa este archivo si tiene menos
de 75 minutos; si no, pide el pronóstico directo a Open-Meteo desde el teléfono.

Mismo formato que guarda la app en el dispositivo:
  {"v": 1, "at": ms, "date": "AAAA-MM-DD", "days": [...], "by": {id: {"d": daily, "c": current}}, "aq": {fecha: pm25}}
"""
import json
import os
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "data", "weather.json")
CITY = (-33.4378, -70.6504, 570)
DAILY = ("weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_min,precipitation_sum,"
         "snowfall_sum,precipitation_probability_max,wind_gusts_10m_max,wind_speed_10m_max,uv_index_max,sunrise,sunset")
CURRENT = "temperature_2m,apparent_temperature,wind_speed_10m,wind_gusts_10m,weather_code"
BUDGET = 9000      # consultas diarias que se permite el robot (Open-Meteo gratis: 10.000/día)
FULL_EVERY_H = 3   # cada cuántas horas se baja el pronóstico de 7 días
UA = {"User-Agent": "Apacheta-weather/1.0 (+https://github.com)"}


def get_json(url, timeout=40):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def with_retry(fn, tries=3):
    for k in range(tries):
        try:
            return fn()
        except Exception as e:  # noqa: BLE001
            print(f"  intento {k + 1} falló: {e}", file=sys.stderr)
            if k + 1 < tries:
                time.sleep(15 * (k + 1))
    return None


def load_trails():
    with open(os.path.join(ROOT, "data", "trails.js"), encoding="utf-8") as f:
        src = f.read()
    start = src.index("{", src.index("RUTAS_DATA"))
    end = src.rindex("}") + 1
    return json.loads(src[start:end])["trails"]


def main(full=False):
    trails = load_trails()
    locs = [("_city", CITY[0], CITY[1], CITY[2])]
    locs += [(t["id"], t["top"][0], t["top"][1], t.get("summit") or t["maxEle"]) for t in trails]
    # Open-Meteo cuenta cada lugar como una consulta (cuota gratis 10.000/día): las rutas en la misma
    # celda de ~3 km y ±100 m de altura comparten pronóstico
    cell = lambda l: (round(l[1] / .03), round(l[2] / .03), round(l[3] / 100))
    uniq = {}
    for l in locs:
        uniq.setdefault(cell(l), l)  # el primero (la ciudad) queda primero
    uniq = list(uniq.values())
    # Cuota: el pronóstico de 7 días (pesa ~1,7 por sus 17 variables) se baja cada FULL_EVERY_H horas;
    # en las otras pasadas solo se renueva el tiempo actual (pesa 1). Con muchos lugares, el tiempo
    # actual se renueva cada step pasadas de 30 min (1 = cada 30 min, 2 = cada hora) para no pasarse.
    slot = datetime.now(timezone.utc).hour * 2 + datetime.now(timezone.utc).minute // 30  # 0..47
    full_runs = 24 // FULL_EVERY_H
    step = next((s for s in (1, 2, 3, 6) if len(uniq) * (full_runs * 1.7 + 48 / s - full_runs) <= BUDGET), 6)
    if not full and slot % step:
        return keep_previous(f"pasada sin consulta para cuidar la cuota ({len(uniq)} lugares: el tiempo actual se renueva cada {step * 30} min)")
    prev = None if full or slot % (2 * FULL_EVERY_H) == 0 else previous()
    light = bool(prev and all(l[0] in (prev.get("by") or {}) for l in locs))
    url = ("https://api.open-meteo.com/v1/forecast?latitude=" + ",".join(f"{l[1]:.4f}" for l in uniq)
           + "&longitude=" + ",".join(f"{l[2]:.4f}" for l in uniq)
           + "&elevation=" + ",".join(str(round(l[3])) for l in uniq)
           + "&current=" + CURRENT + "&timezone=auto" + ("" if light else "&daily=" + DAILY + "&forecast_days=7"))
    aq_url = (f"https://air-quality-api.open-meteo.com/v1/air-quality?latitude={CITY[0]}&longitude={CITY[1]}"
              "&hourly=pm2_5&timezone=America%2FSantiago&forecast_days=5")

    js = with_retry(lambda: get_json(url))
    if js is None:
        return keep_previous("no se pudo descargar el pronóstico")
    arr = js if isinstance(js, list) else [js]
    if len(arr) != len(uniq):
        return keep_previous(f"respuesta incompleta ({len(arr)} de {len(uniq)} lugares)")
    got = {cell(l): {"d": r.get("daily"), "c": r.get("current")} for l, r in zip(uniq, arr)}
    by = {l[0]: {"d": prev["by"][l[0]]["d"] if light else got[cell(l)]["d"], "c": got[cell(l)]["c"]} for l in locs}

    aq = prev.get("aq") if light else None
    aqj = None if light else with_retry(lambda: get_json(aq_url, 25), tries=2)
    if aqj and aqj.get("hourly"):
        days = {}
        for t, v in zip(aqj["hourly"]["time"], aqj["hourly"]["pm2_5"]):
            if v is not None:
                days.setdefault(t[:10], []).append(v)
        aq = {d: round(sum(v) / len(v)) for d, v in days.items() if len(v) >= 12}

    # fecha de hoy en Santiago: la hora local que devuelve Open-Meteo (incluye el horario de verano)
    cur = by["_city"].get("c") or {}
    off = arr[0].get("utc_offset_seconds", -3 * 3600)
    today = (cur.get("time") or datetime.now(timezone(timedelta(seconds=off))).isoformat())[:10]
    if light and prev.get("date") != today:  # cambió el día: hace falta el pronóstico nuevo
        return main(full=True)
    out = {"v": 1, "at": int(time.time() * 1000), "date": today,
           "days": by["_city"]["d"]["time"], "by": by, "aq": aq, "src": "robot"}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"clima OK ({'solo tiempo actual' if light else 'pronóstico completo'}): {len(locs)} lugares ({len(uniq)} consultas), {len(out['days'])} días, PM2,5 {'sí' if aq else 'no'} -> {OUT}")


def previous():
    """El clima que está publicado ahora en el sitio (o None)."""
    base = os.environ.get("PAGES_URL", "").rstrip("/")
    return with_retry(lambda: get_json(base + "/data/weather.json", 20), tries=2) if base else None


def keep_previous(reason):
    """Si Open-Meteo falla, vuelve a publicar el último clima que ya estaba en línea."""
    print(f"AVISO: {reason}; se mantiene el clima publicado anteriormente", file=sys.stderr)
    prev = previous()
    if prev and prev.get("by"):
        with open(OUT, "w", encoding="utf-8") as f:
            json.dump(prev, f, ensure_ascii=False, separators=(",", ":"))
        print("se volvió a publicar el clima anterior")
    # sin clima del robot, la app lo pide directo a Open-Meteo: el sitio se publica igual
    return 0


if __name__ == "__main__":
    sys.exit(main() or 0)
