#!/usr/bin/env python3
"""Genera dist/zones.js: el huso horario de cada ciudad de dist/atlas.js, en su mismo orden.

Necesita tzfpy (mapa de husos de OpenStreetMap, ODbL) y tzdata. Repetir si cambia el atlas
o si un país cambia de huso:  python3 tools/zonas.py
Las diferencias horarias no se guardan: las calcula el navegador con sus reglas al día.
"""
import json
import re
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from tzfpy import get_tz

dist = Path(__file__).resolve().parents[1] / "dist"
atlas = (dist / "atlas.js").read_text()
cities = json.JSONDecoder().raw_decode(atlas[atlas.index("cities=") + 7:])[0]
year = datetime.now().year


def zone(lat, lon):
    # En la costa el punto redondeado puede caer en el agua.
    for step in (0, .05, .1, .2, .4):
        for dlat, dlon in ((0, 0), (step, 0), (-step, 0), (0, step), (0, -step)):
            name = get_tz(lon + dlon, lat + dlat)
            if name and not name.startswith("Etc/"):
                return name
    raise SystemExit(f"Sin huso: {lat} {lon}")


found = [zone(c[2], c[3]) for c in cities]
names = sorted(set(found))


def letters(name):
    """Siglas de enero y julio con su diferencia en minutos. Muchos husos no tienen y salen como números."""
    out = []
    for month in (1, 7):
        at = datetime(year, month, 15, 12, tzinfo=ZoneInfo(name))
        if re.fullmatch("[A-Z]{2,5}", at.tzname()):
            out.append([at.tzname(), int(at.utcoffset().total_seconds() // 60)])
    return out


# Dos letras por ciudad, en base 36.
digits = "0123456789abcdefghijklmnopqrstuvwxyz"
code = "".join(digits[i // 36] + digits[i % 36] for i in map(names.index, found))
short = {n: letters(n) for n in names}
(dist / "zones.js").write_text(
    "// Generado por tools/zonas.py. Husos: IANA, según el mapa de timezone-boundary-builder (© OpenStreetMap, ODbL).\n"
    f"const zoneNames={json.dumps(names, separators=(',', ':'))};\n"
    f"const zoneLetters={json.dumps(short, separators=(',', ':'))};\n"
    f'const cityZones="{code}";\n')
print(len(cities), "ciudades,", len(names), "husos")
