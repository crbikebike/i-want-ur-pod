# Phase 5: web app

**Status: Job 1 approved 2026-12-28. Job 2 in progress.**

## Context

The catalog is built: 275 kept shows, 29,215 episodes, 1,733 arcs (multi-episode stories).
Only the private admin tool can show it. This plan is Phase 5 in `docs/PROGRAM.md`: a
public website where a stranger finds a story-driven show within 3 minutes. The same code
builds the phone apps later.

Your calls from this session:

- Built for strangers finding shows. No marketing page in front.
- Static site with no server. Shows that can't play in a browser link out.
- Keeps the native look: coral and mint, with the signed-off flows.
- The first-run wizard is the heart of the product, so it leads. It ends in recommendations
  and opens into the theme deck. That whole path is the first slice you try.
- Picking a popular show we don't carry still gets a real answer, through a list you approve.
- Import works for apps that can export a file. Everyone else goes straight to favorites.

## Changes to earlier decisions

Approving this plan approves these.

1. **The site reads small JSON files, not the SQLite file.** `PROGRAM.md` says each release
   ships as one `.db`. That file is now 97 MB, too big for a first visit. As JSON, the
   show list is about 30 KB and a typical show page about 4 KB, compressed. SQLite stays
   the source of truth.
2. **The wizard's sample content changes.** The flow in `design/kit/screens/first-run.html`
   stays: app, favorites, topics, recommendations, with back and skip. Its topics (Comedy,
   Technology, Daily News) become the 30 themes, and its sample favorites become real picks.
3. **Episode descriptions are not published in our files.** `.gitignore` marks them as
   other people's copyrighted text. Show pages read them from the live feed instead. Shows
   that link out have episode titles, dates and arcs, but no episode descriptions.

## Job 1 decisions

- The approved design is `design/kit/screens/web-discover.html`, not `first-run.html`.
- Deck cards show the show's description. The older pitch is the fallback.

## Approach

- **App:** Expo with Expo Router in a new `app/` folder, exported as static HTML. Each show
  and theme gets its own page, so shared links have a title and preview image.
- **Data:** a new `catalog/build/export_site.py` reads `catalog/catalog.db` read-only and
  writes the JSON. It works out wizard matches, theme decks, "start here" picks, similar shows and link-out
  targets, so the app only displays them. Output is a build product and stays out of git.
- **Playback:** the browser reads the show's live feed when a show page opens, and streams
  audio from the show's own host. 215 feeds allowed this when tested, 63 blocked it and 2
  failed. The other 65 get a "Listen on Apple Podcasts" button.
- **Recommendations:** the export stores the matches and their reasons. The browser only
  combines the lists for what someone picked, because a static site has no server to do it.
- **Saved shows and wizard answers:** kept in the visitor's browser. No accounts.

## Jobs and stories

Each job ends with a stop. The next job waits for your OK.

### Job 1: approve the design and the bridge list

- **1.1** The wizard is mocked up with real content. *Done when* `first-run.html` shows real
  covers, the 30 themes, and separate paths for apps that can and can't export. I'll check
  each app's current export support before writing that copy.
- **1.2** As a laptop visitor, I get a layout made for a wide screen. *Done when*
  `design/kit/screens/` has desktop mockups of the wizard, theme feed and show deck, with
  keyboard and mouse controls, and `MANIFEST.md` lists them.
- **1.3** As a new visitor, I know what this site is right away. *Done when* the first
  wizard screen carries the name and one line of copy.
- **1.4** Popular shows lead somewhere good. *Done when* I've drafted
  `catalog/build/bridges.json`: about 100 well-known shows, each matched to 3 kept shows
  with a one-line reason.

**Stop 1:** you approve the mockups and the bridge list. No app code before this.

### Job 2: go from first visit to a saved show (the big checkpoint)

- **2.1** The export produces clean data. *Done when* it holds 275 kept shows and 30 themes,
  and no cut or suspect show appears anywhere, including in bridge matches. The database
  has 741 links pointing at shows that aren't kept, so tests must cover this.
- **2.2** I say which app I use. *Done when* Pocket Casts and Overcast users can import a
  file, and Apple Podcasts and Spotify users move straight to favorites. The file is read
  in the browser and never uploaded. Private feed addresses in it are never saved.
- **2.3** I pick favorites. *Done when* the picker searches catalog and bridge shows
  together. A show in neither list gets a plain "we don't know that one yet", and my topics
  carry the recommendations.
- **2.4** I pick topics from the 30 themes. *Done when* all 30 can be seen and scanned.
- **2.5** I get recommendations with reasons. *Done when* each row says what it came from,
  such as "Because you picked Crime Junkie", nothing I already listen to is recommended, and
  skipping every step still gives a good starting set.
- **2.6** From there I browse themes by swiping up and down. *Done when* all 30 work by
  touch, wheel and arrow keys, and "Jump to a theme" works.
- **2.7** I swipe a theme's shows: right saves, left skips. *Done when* it matches the
  tuned gesture numbers in `docs/patterns-from-swift.md` section 2, and buttons do the same
  thing for people who don't swipe.
- **2.8** My saves and answers are there when I come back. *Done when* they survive a
  reload, returning visitors skip the wizard, and they can run it again.
- **2.9** Every card says why to listen. *Done when* the 28 shows with no pitch fall back to
  their own description, and the 17 with no cover use the kit's gradient tile.

**Stop 2:** you use it on your phone at a private hfab link, starting at the wizard. Many
existing pitches talk about chart rankings instead of the story, so judge that copy here
too. I won't rewrite any without you, because the schema marks them as hand-written.

### Job 3: open a show and listen

- **3.1** I open a show and see its story arcs and where to start. *Done when* one show page
  serves every entry point, and tapping an arc filters the episode list.
- **3.2** I press play and hear it. *Done when* streaming works on iPhone Safari, Android
  Chrome and desktop, and a mini-player stays up between pages.
- **3.3** If a show can't play here, I'm sent somewhere it can. *Done when* all 65 have a
  working link, including the 6 kept shows that may lack a home page link today. A feed
  that fails later falls back the same way.
- **3.4** After one show, I'm offered three more. *Done when* similar shows appear with
  their reason, using `catalog/build/queries/next-thing.sql`.

Desktop mockups for the show page come first, with a quick approval.

**Stop 3:** you listen to a few shows on your phone.

### Job 4: search

- **4.1** I search shows and episode titles. *Done when* results match the kit's search
  screens. The episode title index is about 500 KB, so it loads only when search opens.

**Stop 4:** you try ten searches.

### Job 5: go public

- **5.1** The catalog is current. *Done when* `admin/api/comb.py` has pulled episodes since
  July 29, and you've seen the counts before they're saved.
- **5.2** Shared links look right, and there are About and 404 pages. About says how shows
  are picked and how a publisher can ask for removal.
- **5.3** A stranger finds a show in under 3 minutes, wizard included. *Done when* a written checklist in
  `docs/cold-start-checklist.md` passes repeatedly.
- **5.4** The site has a public address. *Done when* your hosting choice is live.

**Stop 5:** you approve before anything is reachable from outside your Tailscale network.

## Hosting

Decided 2026-12-28: GitHub Pages, no custom domain. The address will be
`https://crbikebike.github.io/i-want-ur-pod/`, so every link and asset must work under the
`/i-want-ur-pod` path.

hfab builds the site, because the catalog file is never committed. One command builds it,
runs the checks and pushes the folder to a `gh-pages` branch. The user turned Pages on
2026-12-28, ahead of Jobs 3 and 4, so the first public version finds and saves shows but
doesn't play them. Every show links to Apple Podcasts until Job 3. Publish with
`npm run publish:site` in `app/`. Test builds still run on hfab, private to Tailscale.

GitHub Pages can't be used as free hosting for an online business. Paid features would mean
moving the folder to another host.

## Files

| Path | Change |
|---|---|
| `docs/specs/phase-5-web-app.md` | New. This plan as the phase spec, written first |
| `docs/PROGRAM.md`, `docs/HANDOFF.md` | Record the decision changes and current state |
| `design/kit/screens/`, `design/kit/MANIFEST.md` | Wizard with real content, desktop mockups |
| `catalog/build/bridges.json` | New. Popular shows matched to ours, approved by you |
| `catalog/build/export_site.py` | New exporter |
| `catalog/build/check_feed_access.py`, `feed-access.json` | New. Which feeds a browser can read |
| `catalog/build/tests/test_export_site.py` | New tests |
| `app/` | New Expo app |
| `.gitignore` | Ignore the exported data and app build |

Reuse: `entry-point.sql` and `next-thing.sql` in `catalog/build/queries/`, colors and type
from `design/kit/tokens.html`, fonts in `design/kit/fonts/`, and the playback, deck and
arc-filter rules in `docs/patterns-from-swift.md`.

## Out of scope

Accounts, listening history, user-added feeds, the Up Next queue, app store builds, and
automatic catalog updates. Until the Phase 4 publisher exists, new shows and arcs appear
only when we rebuild. New episodes on the 215 readable shows appear on their own.

## Verification

- **Data:** run `pytest`, then `python -m catalog.build.export_site`, and show you real rows
  for three themes and three shows. Export twice and confirm the files are identical.
- **Wizard:** run it five ways: all skips, catalog favorites only, bridge favorites only, an
  imported file, and a favorite nobody knows. Show you the recommendations from each.
- **App:** unit tests for the import reader, feed reader, saved shows, and the play or
  link-out choice.
- **Screens:** screenshot every changed screen at 390x844 and 1440x900, in light and dark,
  from the built site.
- **Playback:** play one episode from each of ten feeds on different hosts, and open five
  link-outs.
- **Speed:** measure first load on a throttled phone connection before Stop 2 and Stop 5.

Work happens on a new branch, `feat/web-app`, pushed at each stop.
