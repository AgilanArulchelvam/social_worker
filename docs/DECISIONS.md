# Decisions: the single source of truth

Read this first. It says which rules are current, which are still open, and which were replaced.
When a decision changes: add a history row, mark the old one superseded, update the "Current
rules" table and the one file that defines the rule. Other docs must not restate rules.

## Current rules (as of 3 Dec 2026)

| Topic | Rule | Defined in |
|---|---|---|
| Project stage | **WP5 (pilot scope) done 3 Dec: the creator approved the look; `visuals/gallery/reference.json` holds the approved frames. WP6 (voice and audio) in progress: `sw voice` (plan, import, check) built and tested; narration voice is Malar (D1).** Work packages in order, each finished only with evidence. | `docs/IMPLEMENTATION_PLAN.md` |
| Research | Every claim traces to an archived, word-for-word excerpt; high-stakes claims have two independent sources or are attributed to their one source in the script. | `docs/RESEARCH_STANDARD.md` |
| Scripts | One folder per format, one file per version; an approved version is never edited. Every factual paragraph is claim-tagged; quotations exact; one-source claims attributed; disputed claims worded as reports. | `docs/SCRIPT_STANDARD.md` |
| Storyboards | One JSON per format, made from the latest script; covers every narration paragraph once; on-screen figures cite claims and carry a source card; real places need visual references or an openly generic drawing. | `docs/VISUAL_STANDARD.md` |
| Pilot | Episode `001-delimitation-india` (YouTube + Reels) is the pilot (D12). It is made with the pipeline as each work package lands, not by hand. | `docs/IMPLEMENTATION_PLAN.md` |
| Architecture | `docs/ARCHITECTURE.md` is approved as written, with D2 to D10 and D13 decided as recommended (below). | `docs/ARCHITECTURE.md` |
| Independence | Social Worker never reads or writes The Coding Mechanic's config, content or accounts. Useful code is copied and adapted, crediting the source (D3). | `docs/ARCHITECTURE.md` §2, §4 |
| Visual approach | HTML/CSS/SVG + GSAP, rendered with HyperFrames, finished with ffmpeg. No photorealistic AI video, no per-scene video-generation services. Vendored GSAP and fonts; no network during render. | `docs/ARCHITECTURE.md` §8 |
| Approvals | Gates: topic, script (with its research), storyboard, final video; plus an explicit publish. Each approval stores the hash of what was approved and lapses if it changes. `sw approve` is run only after the creator has said so. | `sw/state.py`, `CLAUDE.md` |
| Accuracy | No invented facts, statistics, quotations, people or events. Every factual claim traces to a recorded source. | `docs/ARCHITECTURE.md` §10 (detail: `docs/RESEARCH_STANDARD.md`, WP2) |
| Voice | ElevenLabs library voice "Malar - Warm & Clear Narrator" (Indian English, female, `Txmsc1sMMJjB3YTRQgpO`), model `eleven_multilingual_v2` (D1), generated through the **ElevenLabs MCP connector** by Claude, one take per section, and imported with `sw voice import` (D2, changed 3 Dec); each take is cached by the hash of its text, voice and model; never regenerate to retry; one take per request (never the connector's default of two). | `config/voice.json` |
| Media storage | Audio, renders and scene caches stay **outside git** (git-ignored); git stores hashes in `state.json`. Backed up to `production.json` `media_backup_dir` once the creator names one (D4). | `config/production.json`, `.gitignore` |
| Music and SFX | Free-licence or owner-licensed libraries only, each file with a recorded licence (D5). | `docs/ARCHITECTURE.md` §9 |
| Real people | No likeness: neutral figure, silhouette or name card, unless the creator holds rights to a real image (D6). | `docs/ARCHITECTURE.md` §7a |
| Disputed borders | De facto control with a dashed line for disputed areas; the convention named on screen (D7). | `docs/ARCHITECTURE.md` §16 |
| Language and audience | English, global audience; posting times decided after the pilot (D8). | `config/account.json` |
| Subtitles | Burned in for Reels and Shorts, a caption file for YouTube (D9). | `config/platforms.json` |
| Portrait safe zone | Text and key action stay inside 288–1248 px down and 120–888 px across on 1080×1920: the area Reels, Shorts and TikTok all leave clear, as `hyperframes check` tests it. | `config/platforms.json` |
| LLM work | Done in Claude Code sessions, not through the paid Claude API (D10). | `docs/ARCHITECTURE.md` §5a |
| The Coding Mechanic fixes | Put TCM under git first, then fix its posting prompt and docs, as its own task (WP-T, D13). Not part of WP1. | `docs/IMPLEMENTATION_PLAN.md` |
| Git | Commit and push when the creator asks, and straight after every creator approval (the approved work and its record). No other commits. Never claim a commit or push that didn't happen. | `CLAUDE.md` |

## Still open
| # | Decision | Needed by |
|---|---|---|
| D4b | The backup location for media | First real voice take (WP6) |
| D11 | Posting cadence | After the pilot (WP10) |

## Decision history (newest first)

| Date | Decision | Status | Why |
|---|---|---|---|
| 3 Dec 2026 | D2 changed: narration is generated through the ElevenLabs MCP connector rather than the API with a key; `sw` plans the sections and imports and checks each take. The account is pay-as-you-go with 10,000 characters a month; the pilot needs 9,276 (YouTube 8,418, Reel 858) | **current** | The creator declined the API key form, then: "Elevenlabs mcp is connected" (Claude Code session, 3 Dec) |
| 3 Dec 2026 | D1 changed: narration voice is "Malar - Warm & Clear Narrator" (ElevenLabs library, Indian English, `Txmsc1sMMJjB3YTRQgpO`), model unchanged. After a Bella take of the Reel (865 characters, kept in the take record), the creator asked for a narration-style voice; Claude shortlisted six documentary narrators from preview clips | **current** | The creator: "The voice should be like narration check if there is any make voice for narration", then "Let's go with malar" (Claude Code session, 3 Dec) |
| 3 Dec 2026 | D1 decided: narration voice is ElevenLabs premade "Bella - Professional, Bright, Warm" (`hpp4J3VqNfWAUOO0d1Us`); model `eleven_multilingual_v2` (Claude's default for long-form narration, open to change after the first take) | superseded | The creator: "Use bella" (Claude Code session, 3 Dec) |
| 3 Dec 2026 | WP5 look approved, with the map convention as shown (D7: borders as administered, every disputed area involving India hatched and dashed, convention named on screen) and the rest of the library deferred until an episode needs it | **current** | The creator: "Approved" in reply to the gallery sheets and the three questions (look, border convention, deferral), Claude Code session, 3 Dec |
| 3 Dec 2026 | WP5 built for the pilot's needs: `indiaMap` and `constituencyMesh` (Natural Earth, pinned commit, `scripts/mapdata.py`), counters, share bars, timeline, document and source cards, seat grid, vote board, checklist, name and end cards, freeze lock, balance scale, school, invented states; gallery demos and `scripts/gallery.mjs` (visual regression, type size and safe-zone checks); `SW.fontsReady` loads every face before text is measured. The rest of the brief's library (chamber layouts, street, house, office, routes and markers, newspaper, transitions) is deferred until an episode needs it | **current** | Evidence: `pytest` 91 passed (5 new); `node scripts/gallery.mjs`: 64 frames, 0 problems |
| 3 Dec 2026 | G3 approved for the pilot: YouTube storyboard (22 scenes) and Reel storyboard (6 scenes), with the Parliament building drawn as the generic civic building | **current** | The creator: "Approved" (Claude Code session, 3 Dec) |
| 3 Dec 2026 | WP4 done: `sw storyboard check/assets`, `sw/storyboard.py`, storyboard schema, `docs/VISUAL_STANDARD.md`, `sw script text --numbered`. Pilot storyboards: YouTube 22 scenes (~9.6 min), Reel 6 scenes (~1.1 min); the Parliament building is drawn as the generic civic building because no reference photos are recorded | **current** | Evidence: `pytest` 86 passed (12 new storyboard tests, mutation-checked); `sw storyboard check` 0 errors on both |
| 3 Dec 2026 | Git rule: every creator approval is committed and pushed straight away, without waiting to be asked | **current** | The creator: "whatever things is approved commit it make it as a rule" (Claude Code session, 3 Dec) |
| 3 Dec 2026 | G2 approved for the pilot: YouTube script v2 and Reel script v1 (R4), with the research | **current** | The creator: "Approved" (Claude Code session, 3 Dec) |
| 3 Dec 2026 | WP3 done: `sw script new/check/text`, `sw/script.py`, `docs/SCRIPT_STANDARD.md`; approvals store each file's hash. The check found six untagged lines in the approved YouTube v1, fixed in v2 (tags and two paragraph joins; spoken words unchanged). Reel v1 written from R4 | **current** | Evidence: `pytest` 74 passed (18 new script tests, mutation-checked); `sw script check` 0 errors on YouTube v2 and Reel v1 |
| 3 Dec 2026 | G2 approved for the pilot: research + YouTube script v1 | done (v1 superseded by v2, approved below) | The creator: "approved" (Claude Code session, 3 Dec) |
| 3 Dec 2026 | WP2 done: `sw research init/check`, source and claim schemas, `docs/RESEARCH_STANDARD.md`, shortlist template. The pilot's research is recorded. Its YouTube script v1 is script v2 plus six wording changes the check required (the Ambedkar quote corrected; PRS calculations attributed) | **current** | Evidence: `pytest` 56 passed (14 new research tests, mutation-checked); `sw research check 001-delimitation-india`: 0 errors, 0 warnings |
| 3 Dec 2026 | D12 decided: the pilot is "Delimitation in India: The Complete Story" (`001-delimitation-india`), made through the pipeline (WP2 to WP10) rather than by hand. Topic approved; script v2 (`drafts/delimitation/script_v2.md`) approved by the creator, to be recorded at gate G2 once the research is in WP2's format | **current** | The creator chose "Build pipeline, pilot on it" and "Approve script v2" (answers in the Claude Code session, 3 Dec) |
| 3 Dec 2026 | WP1b look approved; WP2 started | **current** | The creator: "Approve the look" (answer in the Claude Code session, 3 Dec) |
| 3 Dec 2026 | Profile picture changed to a flat world map with every continent and no country marked (`brand/socialworker_avatar_world_*`); the first globe singled out India | **current** | The creator: "why not we point all the continent", then "go ahead" |
| 3 Dec 2026 | Profile kit v3 approved: tagline "Understanding the world, and the people it affects.", YouTube handle `@thesocial_worker01` (same as Instagram; `@socialworker` was taken), description and bio wording, brand colours as a foundation rather than a limit on episodes. No business email or country (creator, 3 Dec) | **current** | The creator's review of `docs/PROFILE_KIT.md` v2: "Approve the brand direction, make the minor description changes, and then update Instagram and YouTube" |
| 3 Dec 2026 | Accounts: Instagram `@thesocial_worker01`; YouTube channel `UCbU4w4gtrXClFg8IoYhGoKA` (the creator's own channel, rebranded as Social Worker). The Coding Mechanic's Instagram connection was removed from Composio | **current** | The creator: "we can use my account and establish it as the social worker"; "Can you remove the the coding mechanic account" |
| 3 Dec 2026 | WP1b built: tokens, `visuals/core`, map / building / figure components, a 10 s spike scene in both ratios | done (approved 3 Dec) | Evidence: `pytest` 42 passed; `hyperframes check` passes for both ratios; `npm run spike` renders both MP4s and contact sheets |
| 3 Dec 2026 | Portrait safe zone changed from 110 / 330 / 60 / 60 px to 288 / 672 / 120 / 192 px (top / bottom / left / right) | **current** | The old values let the apps' own buttons and captions cover text; the new ones are the area HyperFrames 0.10.2 checks (`outside_safe_zone`) |
| 3 Dec 2026 | WP1 done: `sw` CLI, state engine, configs with schemas, pinned dependencies, vendored GSAP 3.15.0 and fonts | **current** | Evidence: `pytest` 33 passed; `sw doctor` 0 failing |
| 3 Dec 2026 | Architecture approved; recommendations taken for D2 to D10 and D13; WP1 started | done | The creator: "approved, go with your recommendations and start WP1" |
| 3 Dec 2026 | Brief received; repository audited; architecture and plan proposed | done | The creator's "Social Worker" brief, Part 18 WP0 |
