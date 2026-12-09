# Creation-window evidence: OpenGame Jam #1 entries

Prepared 2026-12-08 by the compliance audit. Entries: **Lanternfall Daily** (https://opengame.io/g/tmchk58a3b) and **Postcard Planet** (https://opengame.io/g/is8zcksrqv).

Rule (https://opengame.io/rules, section 06 "Made during the Jam", fetched 2026-12-08): "Your game must be created during the Jam. Pre-existing games, and projects already in development, are not eligible." Entries open 18 Nov 2026 and close 18 Dec 2026, 11:59 pm PT. OpenGame "may request development history, source code, or other evidence".

## Summary

- Nothing found in the repository, the workspace or GitHub is dated before **7 Dec 2026**, which is 19 days after the jam opened.
- The strongest positive evidence is a planning document dated 2026-12-07 (`RESEARCH-competitive.md`) that proposes Lanternfall Daily as a new concept to build next, and the Postcard Planet `PLAN.md`, which was written with the jam as a target.
- **Weak point:** the public git history starts with one bulk "first commit" (13,998 added lines) on 2026-12-07T13:29Z that already contains both games. No history exists for the work before that commit. File modification times in this workspace start on the same day and probably reflect when the workspace was set up, not when the code was written. That means the evidence is *consistent with* creation during the jam, but does not by itself *prove* when the first lines were written.

## 1. GitHub repository `hiennguyen-tth/cozyplay` (public)

Source: GitHub REST API, fetched 2026-12-08.

| Field | Value | Source |
|---|---|---|
| Repository created | 2026-12-07T11:19:42Z | `GET /repos/hiennguyen-tth/cozyplay` |
| Last push | 2026-12-08T10:28:17Z | same |
| Commits on `main` | 6 (fits on one page of `per_page=100`) | `GET /repos/hiennguyen-tth/cozyplay/commits?per_page=100` |

| SHA | Author = committer date (UTC) | Message |
|---|---|---|
| c4223e9 | 2026-12-07T13:29:16Z | first commit (root commit, 13,998 additions, 0 deletions) |
| 53ab5a1 | 2026-12-07T14:16:05Z | Portal packages, covers, CORS |
| ffa6270 | 2026-12-07T15:00:54Z | Fix title screens on short viewports |
| 061dcc8 | 2026-12-08T03:22:00Z | QA fixes for small frames on all 7 games |
| d7c7b46 | 2026-12-08T07:53:10Z | Postcard Planet: 43 landmarks, search, continent filter; privacy notes; SDK loading events |
| d7e8fd3 | 2026-12-08T10:28:10Z | Fix QC findings: privacy notes, hide share/UGC on CrazyGames, UI fixes |

Per-file history (`commits?path=...`):
- `src/games/lanternfall/game.js`: c4223e9, 53ab5a1, d7e8fd3. The file is already present in the first commit.
- `src/games/postcard-planet/game.js`: c4223e9, 53ab5a1, 061dcc8, d7c7b46, d7e8fd3. The world expansion to 43 landmarks is a dated commit on 2026-12-08.

Caveats: git author dates are set by the committer's machine and can be changed. GitHub's repository creation time and push time are server-side, but they only show when the code was *uploaded*. The first commit's file list was truncated in the API response, so I confirmed through the per-path queries that both games' `game.js` are in it. I did not see every file.

## 2. Documents in the repository

| File | Date evidence | What it shows |
|---|---|---|
| `RESEARCH-competitive.md` | heading "(as of 2026-12-07)" | It lists OpenGame Game Jam #1 as an upcoming cash-prize jam, proposes "#2 Lanternfall Daily: one-seed-a-day dungeon roguelite" as a new concept, and recommends "Build **Lanternfall Daily** first". It is the strongest written sign that Lanternfall was conceived on or around 7 Dec 2026. It also calls the other five games (camouflage, voice jumper, cleaning, snow globe, cat café) "existing CozyPlay games" on that date. |
| `src/games/postcard-planet/PLAN.md` | no date inside; mtime 2026-12-07 | It says "This game also targets the OpenGame jam", requires an offline first frame and an ad-free build, and records the expansion "+27 landmarks (43 total)". It describes the jam as a design goal, not a later re-labelling. |
| `SPEC.md` | no date inside; mtime 2026-12-07 20:49 +07 | It is a shared studio spec for all CozyPlay games, written for an ad-supported portal (AdSense/CrazyGames). It is a reusable tool/process document, not game content. |
| `src/games/*/README.md` | no dates | no creation dates |
| `thumb.webp` (Lanternfall) | the screenshot shows "Today's Descent · #1207" | The daily-seed counter shows the game was running on 7 Dec. It is not evidence of a start date. |

## 3. File modification times (this workspace)

Command: `find . -path ./node_modules -prune -o -path ./dist -prune -o -type f -printf '%TY-%Tm-%Td %TH:%TM %p\n' | sort`.

- Earliest project file: `src/games/_shared/ads.js` at 2026-12-07 18:11 +07 (11:11 UTC). `node_modules/three` was installed at 2026-12-07 18:09 +07.
- Lanternfall: earliest 2026-12-07 19:12 +07 (`content.json`), latest 2026-12-08 16:56 +07.
- Postcard Planet: earliest 2026-12-07 18:43 +07 (`landmarks/eiffel.js`), latest 2026-12-08 16:56 +07.
- No project file has an mtime before 2026-12-07.

Caveat: the workspace is not a git checkout, and its times may come from a copy or restore. They are not reliable evidence of when the work was first written.

## 4. OpenGame listings (public pages, fetched 2026-12-08)

| Entry | Published | Updated |
|---|---|---|
| Lanternfall Daily | 7 Dec 2026 | 8 Dec 2026 |
| Postcard Planet | 7 Dec 2026 | 8 Dec 2026 (track: Action & adventure, status "Entered") |

## 5. What could not be verified

- **Work before 2026-12-07T13:29Z.** No commits, editor history, AI-chat logs or backups were available to show how the games were developed before the bulk first commit. If OpenGame asks for development history, the most useful additional evidence would be the AI assistant session logs or transcripts with their timestamps, any earlier local repository or backup, and deployment logs from Cloudflare Pages for `cozyplay-games.pages.dev` (first deployment date).
- **Earliest public appearance of the CozyPlay site.** I could not reach web.archive.org or `cozyplay-games.pages.dev` from the audit environment, because the proxy refused the connection. Check the Wayback Machine and the Cloudflare Pages deployment list by hand. If the site or these games were public before 18 Nov 2026, that would be disqualifying, so it should be ruled out.
- **The first commit's full file list.** The API response was truncated. Per-path queries confirmed both games' `game.js`.
- **Whether the shared code (`_shared/leaderboard.js`, the ads adapter, `SPEC.md`, the Cloudflare functions) existed before the jam.** The rules allow reusable libraries and tools, so this should not matter for eligibility, but it is undated.

## 6. Recommendations

1. Keep committing in small, dated steps until the jam closes, and push them. Do not squash or rewrite history.
2. Export and keep the AI-assistant session history for both games, since the code was produced with Claude.
3. Record the Cloudflare Pages first-deploy date and a Wayback check in this file.
