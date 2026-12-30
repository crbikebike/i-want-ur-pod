# Handoff — Phase 5 updated 2026-12-28, the rest written 2026-08-05

The entry point for a fresh session. (This file previously held the July Swift-era kit
reconciliation, superseded by the rewrite — see git history if that matters.)
Everything below is committed and pushed; verify claims against the database, not this
file.

## Where the program stands

| phase | state |
|---|---|
| 1 — catalog + graph | closed |
| 2 — admin workbench | closed |
| 3 — deep labelling | **closed 2026-08-05, merged to `main` (`811422e`)** — record in `HANDOFF-phase3.md` |
| 4 — hfab publisher | **deferred by decision** — stub at `specs/phase-4-hfab-publisher.md` |
| 5 — the web app | **Job 2 live. Job 3 next.** See *Phase 5, exactly where it stopped* below |

Branch: `feat/catalog-workbench`, in sync with origin, merged into `main`. Both pushed.

## Phase 5, exactly where it stopped

Spec: `specs/phase-5-web-app.md`. Branch `feat/web-app`. Job 1 was approved 2026-12-28.
Job 2 is built. Test builds: `http://hfab:8781/i-want-ur-pod/`. In `app/`:

- `npm run build` exports the data and builds `dist/`. `npm test` covers the logic.
- `npm run check:site` walks the built site in Chrome. Run it after every build.
- `node scripts/speed.mjs <address>` times a slow phone.

- `npm run publish:site` builds, checks and pushes to `gh-pages`.

Once the site is live, the user wants their portfolio (`crbikebike/portfolio`) to link to the
site. It already has an i want ur pod image. The GitHub copy is newer than
`~/claude/portfolio`, which isn't a git repo.

**Live since 2026-12-28:** https://crbikebike.github.io/i-want-ur-pod/, served from `gh-pages`,
before playback exists. `node scripts/check-site.mjs --live` checks the public copy.
Share tags, share image and icon went live 2026-12-29 (`app/src/lib/meta.ts`, `app/scripts/brand.mjs`).
First screen (`/`) offers two choices, quiz or explore by topic. The quiz is one question, topics.
The "which app" screen was removed. `/favorites` and `/import/*` still exist but nothing links to them.
Visible text says "topic"; code, data and `/theme/` addresses still say theme.
Next: Job 3 (show page and playback), desktop mockups first.

Still open: the portfolio link. hfab's GitHub account (`aperture-ops-bot`) can't push to
`crbikebike/portfolio`. The edit is one "see it live" link on the i want ur pod card in
`index.html`, placed before its GitHub link.

## The catalog, in one paragraph

276 kept shows, 29,569 live episodes, 201 subjects under 33 themes (the newest theme is
**Formats**: `trailer` 924 episodes, `introducing` 171 — format is the label, decided by
the user from inside the review queue). 1,756 arcs. Run `2026-07-relabel-v176` carries
~50k label rows; `agreement` is filled on all 5,195 once-doubtful labels (3-vote
escalation). Depth: 92 shows at 3, 183 at 4. The whole catalog provably rebuilds from
`curation/source/` — `python3 -m catalog.build.verify_rebuild` must say "rebuild proven".

Shows added after the import go in `catalog/build/added-shows.json` (first: *Dissect*, 2026-12-30).
After adding one: ingest, arcs, labels, `depth` and `edges` rebuild, the five exporters,
then `verify_rebuild`.

## The review loop (live, in use)

The workbench's third tab (`http://hfab:5173/#labels`, phone over tailnet) serves
doubtful labels worst-first — 285 scatter cases remain. Verdicts write through
`edits.label_episodes` and append to `docs/briefs/corrections.md` (27 lines and growing);
**every labelling brief cites that file** — it is the feedback half of the Phase 3 gate.

## Running services + their traps

- API: `python3 -m admin.api.main` — binds the **tailscale IP** (100.117.245.23:8828),
  never loopback. **No auto-reload: restart it after touching admin/api/** or it serves
  stale shapes (this bit twice).
- Web: `cd admin/web && npm run dev` — vite on :5173, hot-reloads, `allowedHosts` covers
  `hfab`. The `/api` proxy must target the tailscale IP — `hfab` resolves to 127.0.1.1
  locally.
- `pkill -f admin.api.main` kills your own shell too (the pattern matches it); run the
  pkill and the restart as separate commands.
- Headless screenshots: `google-chrome --headless --window-size=390,844 --screenshot=…`
  — phone-size visual verification is the house rule for UI changes.

## Parked, recorded, not lost

Redo pass (5,881 under-read/pre-split episodes, fresh run_id) · arc/vocab/runs review
surfaces · `group` entity kind (CHECK-constraint decision) · 661 re-air duplicates ·
remaining vocabulary gap candidates (modern espionage ~8 reports, Kind World's kindness
gap 5, Bear Grease's whole genre, stalking 4 — all in escalation voter reports and
`HANDOFF-phase3.md`).

## Traps that cost real time (short form; long form in HANDOFF-phase3.md)

Name the run_id in every label query — three runs coexist and an unfiltered query
silently sums eras. Set the subagent model on the launch call. `remaining`/top-level
counts span all slices. Depth is derived — after anything touches confidences, run
`depth.rebuild(conn)` **and commit**, or verify_rebuild reports a phantom mismatch.
pytest's default norecursedirs eats a directory literally named `build`.

## Doc map

`PROGRAM.md` phases + gates · `HANDOFF-phase3.md` the Phase 3 record · `SESSIONS.md`
the two-session protocol (dormant) · `briefs/` labelling briefs + `corrections.md` ·
`specs/` per-phase specs · `patterns-from-swift.md` what the old app got right.
