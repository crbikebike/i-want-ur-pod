"""The public site's data: only shows we stand behind, and nothing that points elsewhere."""

import json
import sqlite3
from pathlib import Path

import pytest

from catalog.build import export_site, migrations

CATALOG = Path(__file__).resolve().parents[2]


@pytest.fixture
def db():
    conn = sqlite3.connect(":memory:")
    conn.executescript((CATALOG / "schema.sql").read_text())
    migrations.apply_all(conn, CATALOG / "migrations")
    conn.execute("INSERT INTO themes (id, slug, name) VALUES (1,'fraud','Fraud'), (2,'empty','Empty')")
    yield conn
    conn.close()


def show(db, id_, slug, verdict="keep", deleted=None, theme=1, art="https://x/600x600bb.jpg", desc="A story.", why=None, home="https://apple/x"):
    db.execute("INSERT INTO shows (id, slug, title, author, feed_url, artwork_url, description, why, depth, include_verdict, deleted_at, home_url) "
               "VALUES (?,?,?,'A',?,?,?,?,3,?,?,?)", (id_, slug, slug.title(), f"https://feed/{slug}", art, desc, why, verdict, deleted, home))
    if theme:
        db.execute("INSERT INTO show_themes VALUES (?,?)", (id_, theme))


def link(db, a, b, weight=1.0, kind="shares_subject", why="both dig into The Long Con"):
    db.execute("INSERT INTO edges VALUES ('show',?,'show',?,?,?,?)", (a, b, kind, weight, why))


def episode(db, id_, show_id, arc=None, available=1, deleted=None):
    db.execute("INSERT INTO episodes (id, show_id, guid, title, arc_id, available, deleted_at) VALUES (?,?,?,?,?,?,?)",
               (id_, show_id, str(id_), f"Ep {id_}", arc, available, deleted))


COPY = {"starters": ["a"], "favorites": ["a"], "themes": {"fraud": {"emoji": "x", "g": 0, "hook": "Lies."}}}


def bridge(*matches):
    return {"slug": "big", "title": "Big", "author": "B", "feed_url": None, "artwork_url": None, "matches": list(matches), "why": "Because."}


def test_only_live_kept_shows_are_exported(db):
    show(db, 1, "a"); show(db, 2, "cut", "cut"); show(db, 3, "sus", "suspect"); show(db, 4, "gone", deleted="2026-07-27")
    out = export_site.build(db, [], COPY)
    assert list(out["shows"]) == ["a"]
    assert out["themes"][0]["deck"] == ["a"]


def test_similar_shows_skip_everything_not_exported(db):
    show(db, 1, "a"); show(db, 2, "cut", "cut"); show(db, 3, "sus", "suspect"); show(db, 4, "gone", deleted="2026-07-27"); show(db, 5, "b")
    for other in (2, 3, 4):
        link(db, 1, other, 9.0)
    link(db, 1, 5, 1.0)
    assert [s["slug"] for s in export_site.build(db, [], COPY)["shows"]["a"]["similar"]] == ["b"]


def test_similar_reason_reads_as_a_sentence_about_the_new_show(db):
    show(db, 1, "a"); show(db, 2, "b"); link(db, 1, 2)
    assert export_site.build(db, [], COPY)["shows"]["a"]["similar"][0]["reason"] == "Also about The Long Con"


def test_bridge_match_to_a_deleted_show_stops_the_export(db):
    show(db, 1, "a"); show(db, 4, "gone", deleted="2026-07-27")
    with pytest.raises(export_site.ExportError, match="gone"):
        export_site.build(db, [bridge("a", "gone")], COPY)


@pytest.mark.parametrize("key", ["starters", "favorites"])
def test_unknown_starter_or_favorite_stops_the_export(db, key):
    show(db, 1, "a")
    with pytest.raises(export_site.ExportError, match="nope"):
        export_site.build(db, [], {**COPY, key: ["nope"]})


def test_theme_without_a_written_line_stops_the_export(db):
    show(db, 1, "a", theme=2)
    with pytest.raises(export_site.ExportError, match="empty"):
        export_site.build(db, [], COPY)


def test_theme_with_no_shows_is_left_out(db):
    show(db, 1, "a")
    assert [t["slug"] for t in export_site.build(db, [], COPY)["themes"]] == ["fraud"]


def test_blurb_is_the_description_and_falls_back_to_the_pitch(db):
    show(db, 1, "a", desc="Story", why="Pitch"); show(db, 2, "b", desc="", why="Pitch")
    shows = export_site.build(db, [], COPY)["shows"]
    assert (shows["a"]["blurb"], shows["b"]["blurb"]) == ("Story", "Pitch")


def test_blank_cover_is_exported_as_none_and_dealt_last(db):
    show(db, 1, "a", art=""); show(db, 2, "b")
    out = export_site.build(db, [], COPY)
    assert out["shows"]["a"]["art"] is None
    assert out["themes"][0]["deck"] == ["b", "a"]


def test_counts_only_live_episodes(db):
    show(db, 1, "a")
    db.execute("INSERT INTO arcs (id, show_id, slug, kind, name, source) VALUES (1,1,'x','arc','X','llm')")
    db.execute("INSERT INTO arcs (id, show_id, slug, kind, name, source, deleted_at) VALUES (2,1,'y','arc','Y','llm','2026-08-01')")
    episode(db, 1, 1, arc=1); episode(db, 2, 1, arc=1, available=0); episode(db, 3, 1, arc=2); episode(db, 4, 1, deleted="2026-08-01")
    a = export_site.build(db, [], COPY)["shows"]["a"]
    assert a["episodes"] == 2
    assert a["arcs"] == [{"name": "X", "episodes": 1}]


def test_writing_twice_gives_identical_bytes(db, tmp_path):
    show(db, 1, "a"); show(db, 2, "b"); link(db, 1, 2); link(db, 2, 1)
    for n in ("1", "2"):
        export_site.write(export_site.build(db, [bridge("a")], COPY), tmp_path / n)
    assert (tmp_path / "1").read_bytes() == (tmp_path / "2").read_bytes()
    assert json.loads((tmp_path / "1").read_text())["known"]["big"]["matches"] == ["a"]


def test_every_show_carries_a_place_to_listen(db):
    show(db, 1, "a", home="https://apple/a?uo=4"); show(db, 2, "b", home=None)
    shows = export_site.build(db, [], {**COPY, "listen": {"b": "https://apple/b"}})["shows"]
    assert (shows["a"]["listen"], shows["b"]["listen"]) == ("https://apple/a", "https://apple/b")


def test_a_show_with_nowhere_to_listen_stops_the_export(db):
    show(db, 1, "a", home=None)
    with pytest.raises(export_site.ExportError, match="listen.*'a'"):
        export_site.build(db, [], COPY)
