#!/usr/bin/env python3
"""Fill in cover, author and feed address for each show in catalog/build/bridges.json.

Bridge shows are popular podcasts the catalog does not carry. The wizard needs a cover to
show in its picker and a feed address to recognise the show in an imported file.

Usage: python3 scripts/fetch-bridge-shows.py [--force]

Only an exact or near-exact title match is accepted. A miss is printed and left blank, so a
person can fix it, because the first search result is often a fan show or a recap.
"""
import json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

PATH = Path(__file__).resolve().parent.parent / "catalog/build/bridges.json"
norm = lambda s: re.sub(r"[^a-z0-9]+", " ", s.lower().replace("&", "and").replace("'", "").replace("’", "")).strip()


def match(want, got):
    a, b = norm(want), norm(got)
    return a == b or a.startswith(b + " ") or b.startswith(a + " ")


def search(term):
    q = urllib.parse.urlencode({"term": term, "media": "podcast", "limit": 10})
    req = urllib.request.Request(f"https://itunes.apple.com/search?{q}", headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)["results"]


def main():
    shows = json.loads(PATH.read_text())
    for s in shows:
        if s.get("feed_url") and "--force" not in sys.argv:
            continue
        hit = None
        for term in (s["title"], f"{s['title']} {s['search_hint']}"):
            try:
                hits = [r for r in search(term) if match(s["title"], r["collectionName"]) and r.get("feedUrl")]
            except Exception as e:
                print("ERROR", s["title"], e); hits = []
            time.sleep(3.2)  # Apple allows about 20 searches a minute
            hint = [r for r in hits if norm(s["search_hint"]).split()[0] in norm(r.get("artistName", ""))]
            hits = hint or hits
            if hits:
                hit = hits[0]; break
        if not hit:
            print("MISS", s["title"], flush=True); continue
        s.update(author=hit["artistName"], feed_url=hit["feedUrl"], artwork_url=hit["artworkUrl600"], apple_title=hit["collectionName"])
        print("ok", s["title"], "|", hit["collectionName"], "|", hit["artistName"], flush=True)
        PATH.write_text(json.dumps(shows, indent=2, ensure_ascii=False) + "\n")
    PATH.write_text(json.dumps(shows, indent=2, ensure_ascii=False) + "\n")


main()
