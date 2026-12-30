"""Shows added after the original import live in added-shows.json, not in curation/source/."""

import json

import pytest

from catalog.build import load_source, migrate

ROW = {"title": "A Late Arrival", "author": "Someone", "feedUrl": "https://f/late", "themes": ["music-history"]}


def test_added_shows_follow_the_original_catalog(tmp_path):
    (tmp_path / "catalog.json").write_text(json.dumps([{"title": "First", "feedUrl": "https://f/1"}]))
    added = tmp_path / "added.json"
    added.write_text(json.dumps({"shows": [ROW]}))
    assert [r["title"] for r in load_source.read_catalog(tmp_path, added)] == ["First", "A Late Arrival"]
    assert [r["title"] for r in load_source.read_catalog(tmp_path)] == ["First"]


def test_a_show_already_in_the_catalog_cannot_be_added_again(tmp_path):
    (tmp_path / "catalog.json").write_text(json.dumps([{"title": "Old Name", "feedUrl": "https://f/late"}]))
    added = tmp_path / "added.json"
    added.write_text(json.dumps({"shows": [ROW]}))
    with pytest.raises(ValueError, match="A Late Arrival"):
        load_source.read_catalog(tmp_path, added)


def test_every_added_show_has_what_a_page_needs():
    for row in json.loads(migrate.ADDED_SHOWS.read_text())["shows"]:
        for key in ("title", "author", "feedUrl", "homeUrl", "artworkUrl", "description", "themes"):
            assert row.get(key), f"{row.get('title')}: {key}"
