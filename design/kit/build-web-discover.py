#!/usr/bin/env python3
"""Build design/kit/data/web-discover.js, the real data behind screens/web-discover.html.

Reads catalog/catalog.db (read-only), catalog/build/bridges.json and data/web-copy.json.
The app's exporter replaces this in Job 2; until then it lets the mockup be judged on real
shows and real recommendations.

Usage: python3 design/kit/build-web-discover.py
"""
import json, re, sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
KIT = ROOT / "design/kit"
db = sqlite3.connect(f"file:{ROOT}/catalog/catalog.db?mode=ro", uri=True)
copy = json.loads((KIT / "data/web-copy.json").read_text())
bridges = json.loads((ROOT / "catalog/build/bridges.json").read_text())

# next-thing.sql lets 'suspect' shows through and stops at 3. The public site shows kept
# shows only, and the wizard needs a few spares after removing what someone already hears.
sql = (ROOT / "catalog/build/queries/next-thing.sql").read_text()
assert "s.include_verdict <> 'cut'" in sql and "LIMIT 3;" in sql
sql = sql.replace("s.include_verdict <> 'cut'", "s.include_verdict = 'keep'").replace("LIMIT 3;", "LIMIT 8;")

art = lambda u: re.sub(r"/\d+x\d+bb", "/400x400bb", u) if u else None
themes_of = {}
for show, theme in db.execute("""SELECT s.slug, t.slug FROM show_themes st JOIN shows s ON s.id = st.show_id
    JOIN themes t ON t.id = st.theme_id WHERE s.include_verdict = 'keep' ORDER BY t.id"""):
    themes_of.setdefault(show, []).append(theme)

shows = {}
for id_, slug, title, author, url, why, desc, feed, depth in db.execute(
    """SELECT id, slug, title, author, artwork_url, why, description, feed_url, depth
       FROM shows WHERE include_verdict = 'keep' ORDER BY slug"""):
    n = db.execute("SELECT count(*) FROM episodes WHERE show_id = ? AND available = 1", (id_,)).fetchone()[0]
    arcs = db.execute("""SELECT a.name, count(*) c FROM arcs a JOIN episodes e ON e.arc_id = a.id AND e.available = 1
                         WHERE a.show_id = ? GROUP BY a.id ORDER BY c DESC, a.name LIMIT 4""", (id_,)).fetchall()
    sim = [(r[0], r[4]) for r in db.execute(sql, {"slug": slug})]
    shows[slug] = dict(t=title, a=author, art=art(url), why=why, desc=desc, n=n, feed=feed, depth=depth,
                       arcs=arcs, sim=sim, th=themes_of.get(slug, []))

pull = {}  # how strongly the rest of the catalog connects to a show; orders the decks
for slug, w in db.execute("""SELECT s.slug, sum(e.weight) FROM edges e JOIN shows s ON s.id = e.dst_id
    WHERE e.src_type = 'show' AND e.dst_type = 'show' AND e.kind = 'shares_subject' GROUP BY 1"""):
    pull[slug] = w

themes = []
for slug, name in db.execute("SELECT slug, name FROM themes"):
    deck = [s for s in shows if slug in shows[s]["th"]]
    if not deck:
        continue
    deck.sort(key=lambda s: (shows[s]["art"] is None, -shows[s]["depth"], -pull.get(s, 0), s))
    themes.append(dict(s=slug, n=name, deck=deck, **copy["themes"][slug]))
themes.sort(key=lambda t: -len(t["deck"]))

for b in bridges:
    assert all(m in shows for m in b["matches"]), b["slug"]
known = [dict(s=b["slug"], t=b["title"], a=b.get("author"), art=art(b.get("artwork_url")), feed=b.get("feed_url"),
              m=b["matches"], why=b["why"]) for b in bridges]
assert all(s in shows for s in copy["starters"])

out = dict(shows=shows, themes=themes, bridges=known, starters=copy["starters"])
(KIT / "data/web-discover.js").write_text("window.POD=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(shows), "shows", len(themes), "themes", len(known), "bridges",
      sum(1 for b in known if b["art"]), "with covers;", "no similar:", [s for s in shows if not shows[s]["sim"]])
