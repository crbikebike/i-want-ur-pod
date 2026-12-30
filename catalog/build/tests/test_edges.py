"""Similarity must come from what episodes are about, never from their format."""

import sqlite3

from catalog.build import edges, migrate, migrations
from catalog.build.labels import CURRENT_RUN


def test_two_shows_that_both_publish_trailers_are_not_similar():
    db = sqlite3.connect(":memory:")
    db.executescript(migrate.SCHEMA.read_text())
    migrations.apply_all(db)
    db.executescript("""
        INSERT INTO themes (id, slug, name) VALUES (1,'formats','Formats'), (2,'crime','Crime');
        INSERT INTO subjects (id, slug, name, theme_id) VALUES (1,'trailer','The Trailer',1), (2,'heist','The Heist',2);
        INSERT INTO shows (id, slug, title, feed_url) VALUES (1,'a','A','f/a'), (2,'b','B','f/b'), (3,'c','C','f/c');
        INSERT INTO episodes (id, show_id, guid, title) VALUES
            (1,1,'1','t'), (2,2,'2','t'), (3,1,'3','x'), (4,3,'4','y');
    """)
    db.executemany(
        "INSERT INTO episode_labels (episode_id, subject_id, run_id, role, confidence, model, at) "
        "VALUES (?,?,?,'primary','high','m','2026-01-01')",
        [(1, 1, CURRENT_RUN), (2, 1, CURRENT_RUN), (3, 2, CURRENT_RUN), (4, 2, CURRENT_RUN)])
    edges.build(db)
    got = db.execute("SELECT src_id, dst_id, why, weight FROM edges WHERE kind='shares_subject' ORDER BY 1").fetchall()
    assert [(a, b, w) for a, b, w, _ in got] == [(1, 3, "both dig into The Heist"), (3, 1, "both dig into The Heist")]
    assert got[0][3] == 1.0  # the trailer does not dilute the match either
