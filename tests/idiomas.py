#!/usr/bin/env python3
"""Los textos de SunRing existen en los dos idiomas y no sobra ninguno."""
import json
import re
from pathlib import Path

DIST = Path(__file__).resolve().parent.parent / "dist"


def words(lang, area):
    text = (DIST / "i18n" / lang / f"{area}.js").read_text()
    return json.loads(text[text.index("{") : text.rindex("}") + 1])


def shape(text):
    return set(re.findall(r"\{\d+\}|</?[a-z]\w*", text))


# identity.js, laser.js y tools.js llevan sus propios textos.
shop = "index ui pedestal pedestal-giro pedestal-ui pedestal-piezas editor layout artwork grabados station solar engraving rose cad".split()
pages = {
    "manual": ["guia.html"],
    "ring": ["index.html", *(f"{name}.js" for name in shop[1:])],
    "grabado": ["engraving.js", "pedestal.js", "pedestal-piezas.js"],
}
for area, files in pages.items():
    es, en = words("es", area), words("en", area)
    assert set(es) == set(en), (area, set(es) ^ set(en))
    for key in es:
        assert en[key].strip(), f"{area}: {key} está vacío"
        assert shape(es[key]) == shape(en[key]), f"{area}: {key} pierde huecos o etiquetas"
    code = "".join((DIST / f).read_text() for f in files)
    call = r"""\bgx\(["']([^"']+)["']""" if area == "grabado" else r'\btx\("([^"]+)"'
    used = set(re.findall(call, code)) | (set() if area == "grabado" else set(re.findall(r'data-tx(?:-\w+)?="([^"]+)"', code)))
    assert used == set(es), (area, used ^ set(es))
print("Textos correctos")
