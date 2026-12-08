#!/usr/bin/env python3
"""Genera Brinca.html: un único archivo con el CSS y los 8 scripts incrustados.

Sirve para abrir el juego cuando el navegador no puede leer los archivos
vecinos (por ejemplo, al tocar el HTML desde el gestor de archivos de Android,
que lo entrega como content:// y no resuelve rutas relativas).

Uso:
    python3 build.py
"""

from pathlib import Path
import re

BASE = Path(__file__).resolve().parent
LINK = '<link rel="stylesheet" href="css/style.css" />'


def main() -> int:
    index = BASE / "index.html"
    css = BASE / "css" / "style.css"
    if not index.exists() or not css.exists():
        print("Faltan index.html o css/style.css")
        return 1

    html = index.read_text(encoding="utf-8")

    if LINK not in html:
        print("No encuentro la etiqueta <link> del CSS en index.html")
        return 1
    html = html.replace(LINK, "<style>\n" + css.read_text(encoding="utf-8") + "\n</style>")

    missing = []

    def inline(match: "re.Match[str]") -> str:
        rel = match.group(1)
        path = BASE / rel
        if not path.exists():
            missing.append(rel)
            return match.group(0)
        return "<script>\n" + path.read_text(encoding="utf-8") + "\n</script>"

    html = re.sub(r'<script src="(js/[^"]+)"></script>', inline, html)

    if missing:
        print("Faltan scripts:", ", ".join(missing))
        return 1

    out = BASE / "Brinca.html"
    out.write_text(html, encoding="utf-8")
    print(f"Generado {out.name}: {len(html.splitlines())} líneas")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
