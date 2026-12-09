# Social Worker: architecture proposal (WP0)

**Status: PROPOSAL, awaiting the creator's approval. Nothing below is built yet.**
Written 3 Dec 2026 from an audit of `../thecoding_mechanic/` (TCM) and a check of the tools on this
machine. Every claim about TCM was checked against its code, not just its docs; each one says where
it came from. Anything not yet tested is marked **(unverified)**.

Contents
1. Assessment of the existing system
2. What we can reuse
3. Problems in the existing system that we must not repeat
4. What stays specific to each channel
5. Proposed architecture
6. Directory structure
7. Visual design system
8. HyperFrames and GSAP integration
9. Audio
10. Research and fact-checking
11. Episode state and recovery
12. Cost model
13. Integrations and credentials
14. Work packages: see [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)
15. Testing strategy: see [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md#testing-strategy)
16. Risks, dependencies, assumptions and open decisions

---

## 1. Assessment of the existing system

TCM has two ways of making a reel. Both are verified in code.

### 1a. The older template path (EP15 to EP32)
`content/topics.json` → `pipeline/lint_content.py` → `pipeline/render.py` (Kokoro voice + Pillow
frames streamed to ffmpeg) → `pipeline/qa.py` → `READY_TO_POST.md`, run by `pipeline/run_daily.py`.

- **Reliable:** it's fully scripted and deterministic. Narration drives scene length
  (`make_vo`). It has hard guards: two lines must be at least 0.8 s apart, and narration can't
  run past its scene. It writes a review sheet with every line and its start time, and QA has exit codes.
- **Limits:** only portrait (1080×1920 is hard-coded in `render.py` and `qa.py`). One visual
  language (the blueprint). Scenes are a fixed set of types (`run`, `quiz`, `analogy`…). It's built
  around a code-teaching format.

### 1b. The current story path (EP33, EP35)
The owner's script → six-point review → ElevenLabs (one take, by hand through the MCP connector) →
`silencedetect` + hand cuts → a **hand-written** HyperFrames `index.html` → `npx hyperframes render`
→ ffmpeg combines audio and video with loudnorm → contact sheet → owner approval. Defined only as
prose in `docs/WORKFLOW.md` "Daily reel".

What I checked in `content/drafts/stories/ep35_index.html` (15 KB, one file):
- **One big page.** The CSS, a character drawn from CSS shapes (`#girl`), props, every scene and
  one GSAP timeline all live in the same file.
- **Every time is a hard-coded number** keyed to that one voice take (`show("#c1",0.8,5.8)`,
  `tl.to(..., 59.2)`, `data-duration="63.5"` repeated). Re-timing a single line means editing
  numbers by hand all through the file.
- **GSAP loads from a CDN** (`cdn.jsdelivr.net/npm/gsap@3.15.0`), so rendering needs the network
  and depends on a third party staying the same.
- It follows the HyperFrames contract: `data-composition-id`, `.clip` elements with
  `data-start / data-duration / data-track-index`, and `window.__timelines["main"]` (paused).
- **The source files aren't kept.** `topics.json` points to `output/ep33_story/ep33.mp4` and
  `output/ep35_story/`, but those folders **don't exist** on this machine (`output/` only holds
  `ep15–17`, `exp_lists_*`, `posted/`). `output/` is in `.gitignore`. Only the HTML pages survive,
  copied to `content/drafts/stories/`. **The approved voice takes for EP33 and EP35 aren't here.**

### 1c. The second renderer, `pipeline/render_hf.py`
It generates HyperFrames HTML from `topics.json` scenes and reuses `render.make_vo/make_audio`
(Kokoro). It only supports some scene types: anything else stops with
`render_hf: scene type … isn't built yet`. `run_daily.py` never calls it.

### 1d. Checked on this machine (3 Dec)
| Tool | Result |
|---|---|
| Node | v24.15.0 |
| ffmpeg / ffprobe | 9.0.2 (gyan.dev full build) |
| Python | Anaconda (system) |
| HyperFrames | `npx hyperframes@0.10.2 --version` → 0.10.2. `render` supports `--composition` (render a sub-composition file), `--start/--end` (render a time range), `--fps`, `--quality`, `--crf`, `--docker` (deterministic render), `--workers` |
| `social_worker/` | git repo, branch `main`, one commit (`73faf80 Initial commit`), remote `github.com/AgilanArulchelvam/social_worker` |
| `thecoding_mechanic/` | **not a git repo** (`fatal: not a git repository`) |
| ElevenLabs connector | **not available in this session (unverified)**. TCM's docs name the tools `creative_generate_speech` and `creative_get_flow_run_status` |
| Composio connector | **not available in this session (unverified)** |

---

## 2. What we can reuse

Recommendation: **copy and adapt** these into `social_worker/`, crediting the source, rather than
importing across folders. TCM isn't under version control, so a shared import could break one
channel when the other changes. If both channels later need the same fixed code, extract it into a
small shared package at that point (open decision D3).

| From TCM | Why it's worth keeping | How it's adapted |
|---|---|---|
| `qa.py`: ffprobe probe, two-pass loudnorm measurement, contact sheet | Proven, small | Resolution, fps and length come from config per platform, not hard-coded |
| The audio/video combine command (`-map 0:v -map 1:a … loudnorm=I=-14:TP=-1.5:LRA=11`) | Proven on EP33 and EP35 | Wrapped in `audio.py`, with music, SFX and ducking added |
| Audio lessons: one take sounds best; cut only at the quietest point near a gap, with 20–30 ms fades; ElevenLabs times can be about 0.15 s off; never regenerate to retry | Learned the hard way (EP35) | Written into code and tests, not prose |
| `render.py` timing guards (≥ 0.8 s between lines, narration inside its scene) and the review sheet | Caught real bugs (EP26) | Applied to the new timing layer |
| `scripts/upload_to_composio.sh` (refuses non-Composio URLs and other file types) | Safe, tiny | Copied; also allows `.jpg` thumbnails and `.srt`/`.vtt` |
| The double-post check (list latest media before posting) and "record `posted` immediately" | Prevented double posts | Built into `publish.py` |
| `scripts/build_carousel.js` (Playwright screenshots an HTML element) | Same technique gives thumbnails and covers | Adapted for 1280×720 thumbnails and 1080×1920 covers |
| `.claude/skills/ig-human/detect.py` (flags AI-sounding text, MIT) | Script QA: "must not sound like an AI essay" | Copied with its licence |
| The `DECISIONS.md` pattern (current rules + dated history + superseded) | It worked as one source of truth | Kept, but with a rule that only `DECISIONS.md` and the one file that defines a topic may state that rule |
| The 24 h / 72 h metrics habit and "never fill a missing number" | Good discipline | Extended to YouTube long-form metrics |

**Not reused:** Pillow `render.py` (portrait-only, blueprint-only), Kokoro and Gemini TTS (decision:
ElevenLabs), the `topics.json` scene model (a code-tutorial format), the `ig-*` hook formulas
(reel-hook advice that doesn't fit documentaries; can be used as a reference only).

---

## 3. Problems in the existing system that we must not repeat

| # | Problem (verified) | How Social Worker avoids it |
|---|---|---|
| P1 | The story workflow is prose, followed by hand every time (`WORKFLOW.md` "Daily reel") | Every mechanical step is a script with tests. Claude runs `sw` commands and only writes creative content |
| P2 | Scene times are hard-coded numbers tied to one take (EP35 page) | Scenes refer to **named cues** in the script (`{#vote}`). A timing step works out the seconds from the audio and passes them in. Changing a pause never means editing the HTML |
| P3 | One big HTML page per episode | One small sub-composition per scene, built from a shared component library. Each scene can be previewed and tested on its own |
| P4 | GSAP loaded from a CDN at render time | GSAP and fonts are stored in the repo. No network during render |
| P5 | Approved voice takes and project files lost (`output/` ignored; `ep33_story/` missing) | Approved sources (voice takes, scripts, research) live under `episodes/<id>/` with content hashes. Large media is kept safely (decision D4) and never only in a disposable folder |
| P6 | No state tracking; a failure means starting again | A state file per episode plus cache keys per stage. Resume picks up from the last stage that succeeded |
| P7 | The posting automation prompt describes the old Kokoro path | The Social Worker prompt is generated from the code (`sw` commands), so it can't drift. The TCM prompt is fixed separately (WP-T, below) |
| P8 | Out-of-date docs (PLAN_NEXT_10 ends at EP31, "Next review: 26 Nov", requirements.txt doesn't match SETUP) | Dependencies are pinned in `pyproject`/`package.json` and checked by `sw doctor`. A test fails if a doc names a command or file that doesn't exist |
| P9 | TCM isn't in git, yet the workflow says "commit and push" | Social Worker is a git repo. The workflow only commits when asked, and reports `git status` honestly |
| P10 | `topics.json` (3,600 lines) mixes plan, scripts, scenes and posting records | One folder per episode, with separate files for each stage |
| P11 | QA checks format and loudness only; visual problems are found by eye | Automated black/frozen-frame detection, text-overlap and off-frame checks (in the browser), checks that cues line up with the audio, and audio clipping/gap checks. The contact sheet stays for the human |
| P12 | No tests | pytest + a small Node test runner; a 3-second fixture episode rendered end to end in CI-style runs |

---

## 4. What stays specific to each channel

**Only TCM:** the blueprint theme, gear, badge, the Bella voice, the code-teaching format and
production standard, language neutrality, `topics.json`, account IDs, posting times, ig-hook rules.

**Only Social Worker:** brand, visual system, component library, voice, documentary standards
(research, script, storyboard, QA), episode records, account IDs, platform settings, analytics.

**Shared in spirit, copied in code:** ffmpeg/QA helpers, upload script, Composio posting steps,
the decisions pattern. Social Worker never reads TCM's `config/` or `content/`, and TCM never reads
Social Worker's. A test makes sure no Social Worker file refers to `thecoding_mechanic`.

---

## 5. Proposed architecture

### 5a. Who does what
- **Claude (in a Claude Code session)** does the creative work: topic discovery, research,
  the script draft, the storyboard, and writing scene HTML/SVG from the component library. These
  can't be scripted, but they write to a fixed, validated format.
- **The `sw` command-line tool** (Python) does the mechanical work and keeps the state: validates
  every file, generates voice, works out timing, mixes audio, renders, runs QA, builds the review
  package, posts (only with approval) and records analytics.
- **The creator** approves at four creative gates (topic, research + script, storyboard, final
  video) and at the publish gate. Nothing else asks for approval.

LLM calls go through Claude Code sessions, not the paid Claude API, so the system has no API bill
(decision D10). Scheduled cloud sessions can run the same `sw` commands later.

### 5b. The production pipeline
```
 topic ─► research ─► script ─► storyboard ─► scenes ─► voice ─► timing ─► render ─► QA ─► review ─► publish ─► analytics
  [G1]      [G2]─────────┘          [G3]                     (per platform: youtube / reel / short)      [G4]      [G5]
 Claude    Claude     Claude      Claude     Claude      sw       sw       sw       sw     sw        sw        sw
```
G = creator approval gate. The script and research are approved together at G2, because the
script must trace to the research.

### 5c. Episode data model (`episodes/<id>/`)
| File | Written by | Checked by |
|---|---|---|
| `episode.json` | `sw new` | Schema: id, slug, title, category, formats wanted, status |
| `state.json` | `sw` only | Stage status, hashes, approvals, errors, retries, costs (§11) |
| `research/research.md` + `research/sources.json` + `research/claims.json` | Claude | Every claim has ≥ 1 source; a "high-stakes" claim (statistics, quotations, allegations, casualties) has ≥ 2 independent sources or is marked `single-source` and worded that way |
| `script/<format>/v<n>.md` (youtube, reel, short; one file per version, never overwritten) | Claude / creator | Every factual paragraph carries claim tags (`[C12]`), removed before voicing. Cue markers (`{#vote}`). Each format has its own hook and structure (§7 of the brief). Rules: `docs/SCRIPT_STANDARD.md` |
| `storyboard/<format>.json` | Claude | JSON Schema: every scene has the brief's required fields; every narration segment is covered; each asset exists or is listed as to-build |
| `scenes/<format>/<scene_id>.html` | Claude | Renders alone; passes overlap and blank-frame checks |
| `audio/` (voice takes, `timing.json`, mix) | `sw` | Hash-addressed; takes are never deleted |
| `renders/`, `review/` | `sw` | QA reports |

---

## 6. Directory structure

Adapted from the brief, with fewer files: everything for one episode sits in one folder, which
keeps state and recovery simple.

```
social_worker/
  CLAUDE.md                     short rules for Claude; points to docs/DECISIONS.md
  README.md
  pyproject.toml                Python deps pinned; installs the `sw` command (also `python -m sw`)
  package.json                  hyperframes@0.10.2, gsap, playwright, fonts (d3-geo, topojson added in WP5)
  config/
    account.json                brand, handles, platform account IDs (no secrets)
    voice.json                  provider, voice id, model, settings, pronunciation dictionary
    platforms.json              per-format resolution, fps, length limits, loudness, safe zones
    production.json             gates, cache policy, cost tracking
    visual_style.json           design tokens (colours, type scale, motion durations)
  docs/
    DECISIONS.md  ARCHITECTURE.md  IMPLEMENTATION_PLAN.md
    PRODUCTION_STANDARD.md  RESEARCH_STANDARD.md  VISUAL_STANDARD.md
    WORKFLOW.md  QA_STANDARD.md  ANALYTICS_STANDARD.md
  sw/                           Python package (the brief's pipeline/, merged where small)
    cli.py                      the `sw` command: new|status|record|approve|revoke|unlock|doctor (more per WP)
    state.py                    state machine, hashing, cache, cost log
    schemas/                    JSON Schemas for config/*.json and episode.json
    research.py                 source/claim validation, research report, topic shortlist records
    script.py                   versioning, claim-tag and cue parsing, script lint
    storyboard.py               schema validation, coverage check, asset list
    voice.py                    provider adapters (ElevenLabs API; manual import of an MCP take)
    audio.py                    alignment, silence insertion, cuts with fades, mix, ducking, loudness
    timing.py                   cue resolution → timing.json; subtitles (SRT/VTT)
    render.py                   builds the episode composition, calls HyperFrames, combines with ffmpeg
    qa.py                       research / script / visual / audio / platform checks
    package.py                  review package, thumbnails, cost report
    publish.py                  Composio posting with duplicate and approval guards
    analytics.py                24 h / 72 h metrics, reviews
  visuals/                      the component library (JS + SVG), see §7
    core/                       runtime: cue access, camera, parallax, seeded random, text fitting
    components/                 environments/ characters/ maps/ infographics/ documents/ weather/
    transitions/  typography/  themes/
    vendor/                     gsap.min.js, fonts (OFL), map data (Natural Earth)
  episodes/<id>-<slug>/         one folder per episode (§5c)
  analytics/                    metrics.csv per platform, reviews/
  tests/                        unit, integration (fixture episode), visual regression
  output/                       scratch renders only (git-ignored); finished files are copied to episodes/<id>/review/
```

---

## 7. Visual design system

A proposal for the creator to react to. A visual spike in WP1b will show it on screen before it's
fixed.

### 7a. Direction: "field notes" editorial documentary
The look of a well-made printed atlas or a long-form newspaper feature that has come to life.
Paper, ink, maps and hand-marked annotations, with cinematic depth. Serious without being grim,
clearly illustrated (never pretending to be footage).

| Token | Value | Use |
|---|---|---|
| Paper | `#EFE9DD`, shade `#E2D9C8` | Main ground, land on maps |
| Ink | `#1C1B1A` | Type, line art, borders |
| Slate | `#3D4A57` | Secondary type, architecture shading |
| Deep teal | `#1F5C5B` | Water, institutional colour, the primary accent |
| Signal red | `#C8372D` | Emphasis and annotation marks. **At most one red focus per frame** |
| Ochre | `#C9922E` | Second data series, warm light |
| Night ground | `#14171B` with paper-coloured type | Variant for disasters, conflict and night scenes |

- **Typography (all SIL Open Font Licence, stored in the repo):** Fraunces (display serif: titles,
  chapter cards), Inter (labels, captions, subtitles), IBM Plex Mono (data, dates, coordinates).
  On-screen type: ≥ 44 px in landscape and ≥ 56 px in portrait.
- **Signature devices:**
  1. **On-screen source cards:** a small index-card lower third ("Source: Election Commission of
     India, 4 Jun 2024") whenever a figure or quotation is shown. This makes trust part of the brand.
  2. **Red-ink annotation:** circles, underlines and arrows drawn on (SVG stroke animation).
  3. **Chapter folios:** a newspaper-style dateline card (place · date) for each chapter.
  4. **Paper grain and halftone** texture through SVG filters (`feTurbulence`), applied per layer
     so depth reads clearly.
- **Maps:** flat land in paper shade, water tinted teal, ink hairline borders. The country in focus
  is filled, routes are drawn on, markers pulse once (never loop). Projections are chosen per region.
- **Characters:** flat editorial figures with minimal faces. Rigged SVG groups (head, torso, arms,
  legs with pivot points) so GSAP can animate poses: walk, point, sit, raise hand, vote. Crowds come
  from a seeded generator, so the same crowd always looks the same. **Real people** are shown
  without a likeness (silhouette or neutral figure plus a name label) unless the creator decides
  otherwise (D6).
- **Camera and motion:** 3 to 5 depth layers per environment with parallax. Slow push-ins (≤ 6%
  scale over a scene), pans to follow the narration, match cuts between related shapes (a map pin
  becomes a building). Durations come from `visual_style.json`. No looping idle wobble. Every
  movement must show something or move the eye to it.

### 7b. Making each episode its own film
- A **component** is configurable (a `Chamber` takes a layout: horseshoe, opposing benches,
  hemicycle, or a measured seat plan; a `Building` takes an SVG façade drawn for that building).
- A **scene** is composed per episode from components and custom SVG drawn for that topic
  (for example the façade of a specific parliament, drawn from reference photos recorded in the
  research file).
- `qa.py` flags a scene whose component set and layout match an earlier episode's scene
  (a repetition check), unless the storyboard gives a reason.
- **Accuracy rule:** a real building or place needs references (URLs, recorded in `sources.json`
  with `kind: visual_reference`). If references aren't good enough, the scene uses an openly generic
  illustration and the storyboard says so. It never invents details for a real place.

---

## 8. HyperFrames and GSAP integration

What HyperFrames expects (from EP35, verified): a root with `data-composition-id`, timed `.clip`
elements (`data-start`, `data-duration`, `data-track-index`), and a paused GSAP timeline registered
as `window.__timelines[<id>]`. The CLI renders `index.html`, or one sub-composition with
`--composition` (sub-compositions are referenced from `index.html` with `data-composition-src`),
or a time range with `--start/--end`.

### Proposed design
1. **Scene file:** `scenes/<format>/<scene_id>.html` is a sub-composition that imports
   `visuals/core` and components, and exports `build(tl, cues, ctx)`. It never contains seconds.
   It uses `cues.vote` (the time the word marked `{#vote}` is spoken, relative to the scene),
   `ctx.dur`, `ctx.format` ('landscape' | 'portrait').
2. **Episode composition:** `sw render` generates `index.html` from `timing.json`. It places each
   scene's `data-start/data-duration`, adds the cue table for each scene, and includes the
   transition clips.
3. **Determinism:** GSAP, fonts and map data come from `visuals/vendor/`. Random values use a
   seeded generator. No network. Versions (HyperFrames, GSAP, Node, Chrome, font and component
   hashes) are recorded in `state.json`. `--docker` is available when strict reproducibility matters.
   **3D scenes (7 Dec 2026):** three.js (MIT, pinned 0.159.0, the last classic-script build) is
   vendored like GSAP, for 3D cities and terrain. A 3D scene renders its WebGL canvas synchronously
   from a GSAP tween's `onUpdate`, and everything in it is a pure function of the scene's time, so
   any frame renders on its own. Headless Chromium renders WebGL with SwiftShader (about 20 ms a
   frame with soft shadows at 1080p, measured 7 Dec).
4. **Two aspect ratios:** the landscape and portrait storyboards are written separately. A scene
   can share drawings (the same building SVG) but has its own layout per format. Portrait is never
   a crop of landscape. QA checks safe zones for each platform from `platforms.json`.
5. **Caching per scene (to prove in WP7):** either (a) render each scene with `--composition`,
   cache it by hash, and join with ffmpeg; or (b) render the whole episode and use `--start/--end`
   to re-render only changed parts. Transitions that cross scene boundaries make (a) harder; the
   spike decides. **(unverified: how sub-compositions behave with cross-scene transitions.)**
6. **Previews:** `sw preview <ep> <scene>` renders a draft-quality clip and a 6-frame contact sheet
   in seconds, so Claude and the creator can review scenes before the full render.

Render time to expect: TCM reports about 4 minutes per 60 s of portrait video. A 10-minute
landscape documentary could take 40 minutes or more on this machine **(unverified; measure in the
WP7 spike)**. Scene caching matters for that reason.
**Longer renders are accepted** (the creator, 7 Dec 2026): richer 3D scenes (soft shadows, haze,
textures, more detail) come before render speed.

---

## 9. Audio

1. **Voice:** generated per **section** (a chapter, about 1 to 3 minutes), not per sentence and
   not one take for the whole film:
   - TCM found one take sounds most natural; per-sentence takes sound pieced together.
   - Per-section takes keep the tone continuous and still mean a script change only regenerates one
     section.
   - Each take is cached by `hash(text, voice_id, model, settings)`.
   - Approved takes are kept forever in `audio/takes/`.
   - **Never regenerate to retry.** A bad take is replaced only when the creator asks.

   Whether ElevenLabs' continuity options (passing the previous and next text) are available
   through the route we choose is **(unverified)** (D2).
2. **Alignment:** word times for each take. Either the provider's timestamp output, if the chosen
   route returns it **(unverified)**, or local forced alignment (faster-whisper with word
   timestamps, offline after a one-time model download) **(to evaluate in WP6)**. Times are checked
   against measured silence, given that TCM saw about 0.15 s of drift.
3. **Silence and pauses:** the storyboard says how long to hold (`hold_after: 1.2`). `timing.py`
   places takes on the timeline with those gaps. Cuts inside a take happen only at a measured
   low-energy point with 20–30 ms fades. Changing a pause never regenerates voice.
4. **Mix (ffmpeg):**
   - narration
   - a music bed, ducked under the voice with `sidechaincompress`
   - ambience per scene (rain, crowd murmur)
   - SFX at cue times

   Then two-pass `loudnorm` to −14 LUFS, true peak ≤ −1.5 dBTP, per platform (values in
   `platforms.json`).
5. **Subtitles:** SRT/VTT from the alignment, wrapped to the platform's line length. YouTube gets
   a sidecar caption file. Reels get burned-in captions in the brand style (D9).
6. **Rights:** every music, ambience and SFX file has an entry in `visuals/vendor/audio_licences.json`
   (source, licence, attribution text). QA fails any file without one. The source library is an
   open decision (D5).
   Effects synthesised in code from the scene's hit times are allowed (7 Dec 2026) and recorded
   as "generated in-house".

---

## 10. Research and fact-checking

- **Topic discovery (G1):** Claude searches current events and evergreen subjects and writes a
  shortlist to `episodes/_shortlist/<date>.md`. For each topic it gives why it matters, why it's
  interesting, the story angle, visual opportunities, how well it's sourced, how current it is, and
  the suggested formats. The creator picks one, or supplies their own topic.
- **Research (G2 with the script):**
  1. Claude gathers sources (primary and official first, then reputable news organisations and
     research publications).
  2. It writes `sources.json`: url, title, publisher, author, **published date**, **accessed date**,
     kind (primary | official | news | research | reference | visual_reference), and a short quoted
     excerpt that supports the claim.
  3. It writes `claims.json`: id, the statement, **event date**, status (verified | disputed |
     allegation | interpretation | unresolved), sources, and notes on conflicting accounts.
  4. `research.md` (topic, central question, timeline, facts, people and organisations, locations,
     evidence, conflicting accounts, context, unresolved questions) is generated from the claims and
     sources plus Claude's notes.
- **Rules enforced by `sw research check`:**
  - Every claim has a source.
  - High-stakes claims have two independent sources or are marked `single-source`.
  - A quotation needs a source whose excerpt contains it word for word.
  - Statistics need a primary or official source, or two reputable ones.
- **Rules enforced by `sw script check`:**
  - Every sentence with a number, date, name or quotation has a claim tag.
  - A tagged claim marked `disputed` or `allegation` must be worded that way ("according to",
    "alleged"). A word-list check flags it, and Claude reviews.
- **Current events:** `sw` reruns the freshness step before G4. Claude re-checks the latest
  reporting for every claim dated in the last 30 days and records what changed.
- **Reconstructions:** any illustrated reconstruction of a real event carries an "Illustration"
  marker in the storyboard, which can be shown on screen.
- **Limits:** paywalled sources and fetch failures are recorded, never worked around. Claude
  doesn't treat its own memory as a source.

---

## 11. Episode state and recovery

- **States:** the brief's list, with two simplifications. `RESEARCH_APPROVED` and `SCRIPT_APPROVED`
  are one gate (G2). `VISUAL_ASSETS_READY` is "scenes built and previewed". Each state is stored
  per format where it applies (youtube / reel / short can be at different stages).
- **Each stage** declares its inputs (files plus config sections) and outputs. Before running, `sw`
  computes `key = sha256(input file hashes + config version + tool versions)`. If the outputs exist
  and the stored key matches, the stage is skipped. That gives resume and caching from the same
  mechanism.
- **Approvals:** each approval records the **hash of the thing approved**. If an approved script
  changes, its approval is cancelled and every later stage becomes stale. `sw` refuses to voice an
  unapproved script, and never edits an approved version (it creates `v<n+1>`).
- **`state.json` history:** an entry per stage run with status, start and end time, inputs and
  outputs (hashes), error text, retry count, provider and model, and cost (credits or units where
  known, otherwise `null`, never estimated as fact).
- **Atomic writes** (write to a temporary file, then rename), so an interrupted run never leaves a
  half-written state file.

---

## 12. Cost model

| Item | Basis | Estimate |
|---|---|---|
| ElevenLabs voice | TCM's own figure: about 600–900 credits per ~60 s reel (`SETUP.md`), so about 10–15 credits per second of narration | 10-min documentary ≈ **6,000–9,000 credits**. Reel or Short with its own narration ≈ 600–900 more. The free plan (10,000/month, per TCM's docs) covers about **one documentary a month**. The paid plan needed depends on how often you post (D1). **Check current pricing; not verified here** |
| Rendering | Local CPU, no fees | Time, not money: see §8 |
| Research | WebSearch / web fetch inside Claude Code | Part of the Claude plan; no separate fee assumed. Paywalled sources aren't bought |
| Storage | TCM's EP15 is 8 MB for about a minute | About 100–150 MB per 10-minute master, plus takes and scene caches. Kept out of git, or in Git LFS (D4) |
| Music / SFX | Depends on the library | Nothing with free-licence libraries; a subscription if the creator prefers (D5) |
| Publishing | Composio free plan (per TCM's docs) | Free for posting to your own accounts |

Each episode's `review/cost_report.md` adds up only the recorded costs, and lists anything unknown
as unknown.

---

## 13. Integrations and credentials

| Integration | Used for | Status | Needed from the creator |
|---|---|---|---|
| ElevenLabs | Narration | Used by TCM through the MCP connector; **not available in this session** | Decide API key (scripted, cacheable, automatic) or MCP (Claude calls it, files are imported) (D2); choose the voice (D1) |
| Composio + Instagram | Reels, insights, comments | TCM is connected; **Social Worker accounts unknown** | A new Business/Creator Instagram account connected in Composio, with its user ID |
| Composio + YouTube | Long-form, Shorts, captions, thumbnails | TCM is connected; **unknown for Social Worker** | The channel connected; a verified channel (custom thumbnails need it); whether caption-track and thumbnail upload tools exist in Composio **(unverified)** |
| YouTube Analytics (retention, CTR, impressions) | Long-form analytics | **(unverified)**: the Data API's video details don't include retention or CTR; it may need the YouTube Analytics API | Possibly an extra OAuth scope or a manual export |
| HyperFrames 0.10.2 | Rendering | **Verified** on this machine | – |
| ffmpeg 9.0.2, Node 24 | Audio/video | **Verified** | – |
| Playwright + Chromium | Thumbnails, QA overlap checks | Not installed here | Installed in WP1 |
| Natural Earth map data | Maps | Public domain | – |
| faster-whisper (optional) | Alignment, subtitle timing | Not installed | One-time model download |

Secrets go in environment variables or the user's credential store. They are never written to
`config/` or git.

---

## 14–15. Work packages and testing
See [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

---

## 16. Risks, dependencies, assumptions and open decisions

### Risks (biggest first)
1. **Visual quality of SVG authored by Claude.** Accurate architecture and detailed environments
   drawn as SVG by Claude is the hardest part of the brief and may fall short of "premium
   documentary" without iteration. *Mitigation:* visual spike first (WP1b); a component library
   that improves with every episode; the creator may supply SVG/vector assets (with rights).
2. **Render time for long-form.** It may be 40+ minutes per pass. *Mitigation:* scene caching,
   draft previews, parallel workers.
3. **ElevenLabs credits.** About one documentary a month on the free plan. *Mitigation:* section
   caching, no retries, paid plan (D1).
4. **Accuracy and legal risk** on political and current-affairs topics (defamation, disputed
   facts). *Mitigation:* claims register, the high-stakes rule, wording checks, creator gates;
   final responsibility stays with the creator.
5. **Context limits** while Claude writes a long film. *Mitigation:* scene-by-scene authoring into
   files; nothing depends on one session remembering everything.
6. **Connector capability gaps** (YouTube captions, thumbnails, analytics through Composio).
   *Mitigation:* verify in WP9 before relying on them; manual upload as a documented fallback.
7. **Disputed borders and names on maps.** *Mitigation:* a written policy (D7): disputed areas hatched and dashed.
   The convention sentence is no longer shown on screen (the creator, 9 Dec 2026).
8. **HyperFrames is pinned at 0.10.2.** An upgrade may change behaviour. *Mitigation:* pinned
   version; a fixture-render test before any upgrade.

### Assumptions
- English narration and on-screen text.
- The audience is global, with Indian prime time as a posting reference (as for TCM). To confirm (D8).
- The creator approves at G1–G4 within a day or so.
- The production machine is this Windows PC, with cloud sessions possible later.

### Open decisions for the creator
| # | Decision | My recommendation |
|---|---|---|
| D1 | Voice: which ElevenLabs voice and model, and which plan | Shortlist 3 documentary voices; you choose after a 30-second test on the pilot script |
| D2 | ElevenLabs route: API key (scripted) or MCP (Claude-driven) | **API key**: lets `sw` cache, time and resume without Claude reproducing calls by hand |
| D3 | Shared code: copy-and-adapt or a shared package | **Copy and adapt** now; extract later if it's duplicated and stable |
| D4 | Large media: Git LFS, or outside git with a backup folder | **Outside git** plus a backup to a cloud drive of your choice; git stores hashes and manifests |
| D5 | Music and SFX source | Free-licence libraries with recorded licences (for example YouTube Audio Library, downloaded by hand), or a subscription library you already have |
| D6 | Depicting real people (politicians, public figures) | **No likeness**: a neutral figure, silhouette or name card. Use a real photo only if you have the rights |
| D7 | Policy for disputed borders and names | Show de facto control with a dashed line and hatching for disputed areas; no convention sentence on screen (the creator, 9 Dec 2026) |
| D8 | Audience, language, posting times | English; global; times decided after the pilot |
| D9 | Subtitles: burned in for reels, sidecar for YouTube | Yes to both |
| D10 | LLM work in Claude Code sessions (no API bill) or the Claude API (fully automatic) | **Claude Code sessions** |
| D11 | Posting cadence (documentaries per month, reels per week) | Decide after the pilot shows real production time and cost |
| D12 | The pilot topic | Your choice. Ideally something with a building, a map and a timeline (for example how a specific parliament passes a law) so it tests the library |
| D13 | TCM fixes: put TCM under git first, then fix its posting prompt and docs (WP-T) | Yes, as a separate, small piece of work, before anything else touches TCM |
