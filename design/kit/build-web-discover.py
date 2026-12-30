#!/usr/bin/env python3
"""Build design/kit/data/web-discover.js for the two web mockups.

Same data as the real site (catalog/build/export_site.py), in the mockup's short keys.

Usage: python3 design/kit/build-web-discover.py
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from catalog.build import export_site  # noqa: E402

d = export_site.load()
art = lambda u: re.sub(r"/\d+x\d+bb", "/400x400bb", u) if u else None
out = dict(
    shows={s: dict(t=x["title"], a=x["author"], art=art(x["art"]), desc=x["blurb"], n=x["episodes"], feed=x["feed"],
                   arcs=[[a["name"], a["episodes"]] for a in x["arcs"]], sim=[[r["slug"], r["reason"]] for r in x["similar"]])
           for s, x in d["shows"].items()},
    themes=[dict(s=t["slug"], n=t["name"], deck=t["deck"], emoji=t["emoji"], g=t["g"], hook=t["hook"]) for t in d["themes"]],
    bridges=[dict(s=s, t=b["title"], a=b["author"], art=art(b["art"]), feed=b["feed"], m=b["matches"], why=b["why"])
             for s, b in d["known"].items()],
    starters=d["starters"])
(ROOT / "design/kit/data/web-discover.js").write_text("window.POD=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(out["shows"]), "shows", len(out["themes"]), "themes", len(out["bridges"]), "bridges")
