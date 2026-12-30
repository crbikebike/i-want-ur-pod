"""Write the public website's data: `app/data/catalog.json`.

The site has no server, so every choice that needs the catalog is made here: which shows
may appear, what each one leads to and why, and the order decks are dealt. The app only
joins these lists for what someone picked.

A show is public when it is `keep` AND not deleted. Both checks matter: five deleted shows
still say `keep`, and 741 show-to-show edges point at shows that are not public.

A bad reference in a hand-written file (bridges, starters, favorites) raises instead of
being dropped. Dropping it would ship a wizard answer with a hole in it.

    python -m catalog.build.export_site
"""

from __future__ import annotations

import argparse
import json
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DB = ROOT / "catalog/catalog.db"
BRIDGES = ROOT / "catalog/build/bridges.json"
COPY = ROOT / "design/kit/data/web-copy.json"
# Apple Podcasts pages for shows whose home_url is empty. Each was matched by feed address.
LISTEN = ROOT / "catalog/build/listen-links.json"
OUT = ROOT / "app/data/catalog.json"
NEXT_THING = ROOT / "catalog/build/queries/next-thing.sql"

PUBLIC = "s.include_verdict = 'keep' AND s.deleted_at IS NULL"
SIMILAR = 8  # the wizard shows six and needs spares after removing what someone already hears
ARCS = 4


class ExportError(Exception):
    """The source files disagree with the catalog. Nothing is written."""


def _similar_sql() -> str:
    """next-thing.sql is the one place ranking is defined. The public site narrows it."""
    sql = NEXT_THING.read_text()
    for old, new in (("s.include_verdict <> 'cut'", PUBLIC), ("LIMIT 3;", f"LIMIT {SIMILAR};")):
        if sql.count(old) != 1:
            raise ExportError(f"next-thing.sql changed: expected one {old!r}")
        sql = sql.replace(old, new)
    return sql


def _reason(why: str) -> str:
    for prefix in ("both dig into ", "both cover "):
        if why.startswith(prefix):
            return "Also about " + why[len(prefix):]
    return why[:1].upper() + why[1:]


def build(db: sqlite3.Connection, bridges: list[dict], copy: dict) -> dict:
    similar_sql = _similar_sql()
    shows, rank, links = {}, {}, copy.get("listen", {})
    for id_, slug, title, author, art, desc, why, feed, depth, home in db.execute(
        f"""SELECT id, slug, title, author, artwork_url, description, why, feed_url, depth, home_url
            FROM shows s WHERE {PUBLIC} ORDER BY slug""").fetchall():
        live = "e.available = 1 AND e.deleted_at IS NULL"
        arcs = db.execute(
            f"""SELECT a.name, count(*) n FROM arcs a JOIN episodes e ON e.arc_id = a.id AND {live}
                WHERE a.show_id = ? AND a.deleted_at IS NULL
                GROUP BY a.id ORDER BY n DESC, a.name, a.id LIMIT {ARCS}""", (id_,)).fetchall()
        shows[slug] = {
            "title": title, "author": author, "art": art or None, "blurb": desc or why or "", "feed": feed,
            "listen": (home or links.get(slug) or "").split("?")[0],
            "episodes": db.execute(f"SELECT count(*) FROM episodes e WHERE show_id = ? AND {live}", (id_,)).fetchone()[0],
            "arcs": [{"name": n, "episodes": c} for n, c in arcs],
            "similar": [{"slug": r[0], "reason": _reason(r[4])} for r in db.execute(similar_sql, {"slug": slug})],
        }
        pull = db.execute("""SELECT coalesce(sum(weight), 0) FROM edges WHERE dst_type = 'show' AND dst_id = ?
                             AND src_type = 'show' AND kind = 'shares_subject'""", (id_,)).fetchone()[0]
        # Covers first, then the best-labelled shows, then the best-connected ones.
        rank[slug] = (not art, -depth, -round(pull, 6), slug)

    themes = []
    for slug, name in db.execute("SELECT slug, name FROM themes WHERE deleted_at IS NULL ORDER BY slug").fetchall():
        deck = [r[0] for r in db.execute(
            f"""SELECT s.slug FROM show_themes st JOIN shows s ON s.id = st.show_id JOIN themes t ON t.id = st.theme_id
                WHERE t.slug = ? AND {PUBLIC}""", (slug,))]
        if not deck:
            continue
        if slug not in copy["themes"]:
            raise ExportError(f"theme {slug!r} has shows but no line in web-copy.json")
        themes.append({"slug": slug, "name": name, **copy["themes"][slug], "deck": sorted(deck, key=rank.get)})
    themes.sort(key=lambda t: (-len(t["deck"]), t["slug"]))

    known = {b["slug"]: {"title": b["title"], "author": b["author"], "art": b["artwork_url"], "feed": b["feed_url"],
                         "matches": b["matches"], "why": b["why"]} for b in bridges}
    mute = [s for s, x in shows.items() if not x["listen"]]
    if mute:
        raise ExportError(f"nowhere to listen, add to listen-links.json: {mute}")
    bad = [f"bridge {s!r} is already in the catalog" for s in known if s in shows]
    bad += [f"bridge {s!r} -> {m!r}" for s, b in known.items() for m in b["matches"] if m not in shows]
    bad += [f"starter {s!r}" for s in copy["starters"] if s not in shows]
    bad += [f"favorite {s!r}" for s in copy["favorites"] if s not in shows and s not in known]
    if bad:
        raise ExportError("not a public show: " + "; ".join(bad))
    return {"shows": shows, "themes": themes, "known": known, "starters": copy["starters"], "favorites": copy["favorites"]}


def write(data: dict, out: Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")


def load() -> dict:
    db = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    try:
        copy = {**json.loads(COPY.read_text()), "listen": json.loads(LISTEN.read_text())}
        return build(db, json.loads(BRIDGES.read_text()), copy)
    finally:
        db.close()


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args()
    try:
        data = load()
    except ExportError as e:
        print(f"export stopped: {e}", file=sys.stderr)
        return 1
    write(data, args.out)
    print(f"{len(data['shows'])} shows, {len(data['themes'])} themes, {len(data['known'])} bridges -> {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
