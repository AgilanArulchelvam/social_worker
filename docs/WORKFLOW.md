# Workflow: how to use the production line

This file says **how to run** things. The rules are in [DECISIONS.md](DECISIONS.md) and the design
is in [ARCHITECTURE.md](ARCHITECTURE.md). It grows with each work package: only commands that exist
are listed here.

## Setup (once per machine)
```powershell
uv venv .venv --python 3.13
uv pip install --python .venv\Scripts\python.exe -e ".[dev]"
npm ci                                  # hyperframes, gsap, playwright, fonts (pinned in package-lock.json)
npx playwright install chromium
npm run vendor                          # only after changing a pinned browser package; updates visuals/vendor/
npm run tokens                          # only after editing config/visual_style.json; updates visuals/core/tokens.*
.venv\Scripts\sw doctor                 # must end with "0 failing"
.venv\Scripts\python -m pytest          # all tests pass
```
`sw` is `.venv\Scripts\sw` (or `.venv\Scripts\python -m sw`).

## The visual spike (WP1b)
```powershell
npm run spike                           # checks and renders the 10 s spike scene in both ratios (about 1.5 min)
npm run spike -- --draft                # faster, lower quality
```
Output: `output/spike/spike-01-landscape.mp4`, `spike-01-portrait.mp4` and a contact sheet for each.
The scene is `visuals/spike/scene.js`; its cue times are in `visuals/spike/timing.json`.
`visuals/spike/build.mjs` writes `visuals/index.html` (the one root composition HyperFrames
renders) for one format at a time; that file is generated and git-ignored.

## Component library and gallery (WP5)
```powershell
node scripts/gallery.mjs                # every component in both formats vs the approved frames (about 15 s)
node scripts/gallery.mjs --sheet        # also writes output/gallery/landscape.png and portrait.png
node scripts/gallery.mjs --update       # re-record the approved frames: only after the creator approves the look
.venv\Scripts\python scripts/mapdata.py  # rebuild visuals/data/india.js from Natural Earth (pinned commit)
```
One component at full size: open `visuals/gallery/frame.html?demo=india_map&format=portrait` in a browser.
Rules: `docs/VISUAL_STANDARD.md` "Component library".

## Brand images
```powershell
npm run brand                           # output/brand/avatar.png (1080x1080) and banner.png (2560x1440)
```
Made from `visuals/brand/avatar.html` and `banner.html` with the same tokens and components as the videos.
Neither Instagram's nor YouTube's API can set a profile picture or banner, so the creator uploads them.

## An episode, stage by stage
| Step | Who | Command |
|---|---|---|
| Create | Claude, when the creator gives or picks a topic | `sw new "<title>" --category <category> [--formats youtube,reel]` |
| Topic brief | Claude fills `episodes/<id>/topic.md` | `sw record <id> topic` (fails while any FILL is left) |
| Topic approval | **The creator** says yes; then Claude records it | `sw approve <id> topic --note "<where the creator said yes>"` |
| Research | Claude writes `research/` (`sw research init <id>` makes the templates; rules in `docs/RESEARCH_STANDARD.md`) | `sw research check <id>`, then `sw record <id> research` |
| Script per format | Claude runs `sw script new <id> --format <format>` and writes the version it creates (never edits an approved version) | `sw script check <id> --format <format>`, then `sw record <id> script --format <format>` |
| Script approval | **The creator** | `sw approve <id> script:<format> --note "..."` (covers the research too) |
| Storyboard | Claude writes `storyboard/<format>.json` (paragraph numbers from `sw script text <id> --format <format> --numbered`) | `sw storyboard check <id> --format <format>`, then `sw record <id> storyboard --format <format>`; `sw storyboard assets` lists what to build |
| Scene scores and stills | For each scene, Claude writes a one-page **score** (`storyboard/scores/<format>/<scene>.md`): the one idea of each shot, the camera move, and the six cues (light, texture, depth, motion, effects, sound) with the hit times where sound lands on an action. Then renders 3–4 **stills** (`node scripts/render.mjs <episode dir> <format> --stills t1,t2,...`). **The creator approves score and stills before the scene is animated** | Method from the Animation Director skill (adopted 7 Dec 2026); rules in `docs/VISUAL_STANDARD.md` "Directing a scene" |
| Narration | Claude writes tone directions in `voice/<format>.directions.json` (eleven_v4 tags by paragraph number, never in the script), runs `sw voice plan <id> --format <format>`, generates one take per section through the ElevenLabs connector (`generations_count` 1, never retried), and imports it with `sw voice import <id> --format <format> --section sNN --url URL --flow ID --credits N` | `sw voice check <id> --format <format>`, then `sw record <id> voice --format <format>` |
| Subtitles | `sw subtitles <id> --format <format>` after `sw voice align`: the approved narration's words, timed to the takes' pauses. Writes `subtitles/<format>.srt` and `.vtt` (YouTube's caption file) and, for Reels and Shorts, `.ass`, which the render burns in | The command fails if a burned line is wider than the safe zone; the render fails if scene text sits under the captions |
| Storyboard approval | **The creator** | `sw approve <id> storyboard:<format> --note "..."` |
| Review of a render | Claude steps through the frames around every action and both sides of every cut, checks the first and last frame, scores the six cues 0–2, and runs the mechanical check (blank or frozen frames, one-frame flashes, loudness, sound against its hit) before sending anything; then says exactly what was not checked (real-time playback, listening) | `docs/VISUAL_STANDARD.md` "Directing a scene" |
| Later stages | `sw` itself | Added in WP6 to WP9 |

At any time: `sw status` (all episodes) or `sw status <id>` (stages, approvals, costs).

## What happens when something changes or fails
- A stage that already finished is **skipped** if nothing it reads, writes or depends on has changed.
- Changing an approved file (topic, research, script, storyboard, final package) **cancels the
  approval**. The stages after it refuse to run until it's approved again.
- A failed stage is recorded with its error, and running it again resumes from there.
- An interrupted run leaves `state.json` intact. If a crash leaves a lock behind, `sw unlock <id>`
  removes it (locks older than `lock_stale_hours` are cleared automatically).
