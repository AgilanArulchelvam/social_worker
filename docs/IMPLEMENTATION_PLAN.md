# Implementation plan

**Status: PROPOSAL, awaiting the creator's approval of [ARCHITECTURE.md](ARCHITECTURE.md).**
Each work package (WP) ends with evidence: a test run, a rendered file or a QA report. Writing the
documentation alone doesn't finish a WP. WPs are done in order; each one is a separate, reversible
set of commits made only when the creator asks.

The order differs from the brief in one place: a **visual spike (WP1b)** comes before the research
and script engines. Visual quality is the biggest risk (ARCHITECTURE §16), and it's cheaper to find
that out on one scene than after building everything else.

| WP | What | Delivers | Done when (evidence) |
|---|---|---|---|
| **WP0** | Repository audit and architecture | `docs/ARCHITECTURE.md`, this plan, `docs/DECISIONS.md`, `CLAUDE.md` | **Done; approved 3 Dec** |
| **WP-T** | TCM fixes, done separately (only if D13 is approved) | `git init` for TCM with a first commit of its current state; fix `docs/SCHEDULE_PROMPTS.md` for the ElevenLabs + HyperFrames path; fix `PLAN_NEXT_10.md`, the review date in `DECISIONS.md`, `requirements.txt` | TCM's `lint_content.py` and `qa.py` still run as before; `git diff` shows only the doc changes |
| **WP1** | Foundation (**done 3 Dec**: 33 tests pass; `sw doctor` 0 failing, 4 warnings for open decisions) | `sw.py` CLI (`new`, `status`, `doctor`); `sw/state.py` (state machine, hashing, cache, atomic writes, cost log); config files and their schemas; episode folder layout; `pyproject.toml`, `package.json` with pinned versions; vendored GSAP and fonts | pytest: state transitions, approval cancelled when a hash changes, resume skips completed stages, interrupted write leaves the state intact. `sw doctor` reports Node, ffmpeg, HyperFrames, Playwright |
| **WP1b** | **Visual spike** (**built 3 Dec**: 42 tests pass; `hyperframes check` passes for both ratios; **look approved by the creator 3 Dec**) | Design tokens; `visuals/core` (cues, camera, parallax, seeded random); 3 components (map, building façade, figure); **one 10 s scene in both 16:9 and 9:16**, using a timing file but no voice | A rendered MP4 for each ratio and a contact sheet. **The creator approves the look** (or we change it before going on) |
| **WP2** | Research and topic engine (**done 3 Dec**: 56 tests pass; `sw research check` passes on `001-delimitation-india` with 51 archived sources and 39 claims) | `sources.json` / `claims.json` schemas; `sw research check`; shortlist and research report templates; `docs/RESEARCH_STANDARD.md` | Tests: a missing source, an unbacked quotation and a single-source statistic are each caught. One real topic researched end to end |
| **WP3** | Script engine (**done 3 Dec**: 74 tests pass; `sw script check` passes on the pilot's YouTube v2 and Reel v1) | Versioned scripts; claim tags and cue markers; `sw script check` (traceability, wording for disputed claims, AI-text detector); format adaptations (youtube / reel / short); approval gate | Tests: an untagged statistic fails; an approved version can't be overwritten; editing it creates v<n+1> and cancels the approval |
| **WP4** | Storyboard engine (**done 3 Dec**: 86 tests pass; `sw storyboard check` passes on the pilot's YouTube and Reel storyboards) | Storyboard JSON Schema (every field from the brief); coverage check (every narration segment has a visual); asset list; `docs/VISUAL_STANDARD.md` | Tests: a scene without a visual, an uncovered segment and a missing asset are each caught |
| **WP5** | Visual design system (**pilot set done 3 Dec**, look approved by the creator: 16 components, India map data, gallery, `node scripts/gallery.mjs` 64 frames pass; chamber, street, house, office, routes, newspaper and transitions deferred until needed) | Component library: environments (building, chamber with layouts, street, house, school, office), characters (rig + poses + seeded crowd), maps (Natural Earth, projections, borders, routes, markers), infographics (timeline, charts, counters, documents, newspaper, source card), transitions, typography | A visual regression test renders each component at fixed times and compares against approved frames. A gallery page the creator can browse |
| **WP6** | Voice and audio | `voice.py` (route decided by D2), per-section cache; alignment (provider timestamps or faster-whisper, decided by test); `audio.py` (gaps, cuts with fades, music bed with ducking, ambience, SFX, two-pass loudness); subtitles; licence check | Tests on synthetic audio: a cut lands at the quietest point with no click; changing a pause doesn't regenerate voice; output hits −14 LUFS ±1; QA fails an SFX with no licence |
| **WP7** | Renderer | `sw render`: episode composition from `timing.json`, cue injection, both ratios, HyperFrames call, final combine of audio and video; spike on per-scene caching (`--composition` vs `--start/--end`); version recording | A 3-scene fixture episode renders in both ratios, deterministically (two renders give the same frame hashes); one changed scene doesn't re-render the others (if the spike approach allows it) |
| **WP8** | QA and recovery | `sw qa` (format, black and frozen frames, text overlap and off-frame through Playwright, safe zones, clipping, gaps, cue/audio alignment, repetition, subtitle timing); review package with thumbnail, cover, caption, description, storyboard, references, QA report, cost report; retries and resume | Each QA check has a test that feeds it a broken input. Killing a render partway and running again resumes without regenerating voice |
| **WP9** | Publishing and analytics | `sw publish` (approval hash must match the final file; duplicate check; correct account check; Composio upload; record the result); `sw metrics` at 24 h and 72 h; review template | Tested against the real accounts only with the creator present. A dry-run mode tested automatically. Composio capabilities for captions, thumbnails and analytics checked and recorded |
| **WP10** | End-to-end pilot | One YouTube documentary + one Instagram Reel adaptation (+ a Short if it suits) | Every acceptance criterion in the brief (Part 19) ticked with a pointer to its evidence: test output, file or report |

## Testing strategy
- **Unit (pytest):**
  - state machine and cache keys
  - schema validation
  - claim and cue parsing
  - timing resolution
  - audio cut/fade/gap functions on synthetic signals
  - each QA check fed a known-bad input
- **Component (Node + HyperFrames):** each visual component renders at fixed times. Frames are
  compared to approved reference images with a perceptual hash, and a tolerance set in config.
- **Integration:** a 3-scene, about 15-second fixture episode with a pre-recorded fixture voice
  file, so no credits are spent. It goes through timing → render (both ratios) → QA → review
  package on every change to `sw/` or `visuals/core`.
- **Determinism:** the fixture rendered twice gives identical frame hashes.
- **Isolation:** a test fails if any Social Worker file mentions `thecoding_mechanic` paths or
  TCM's account IDs.
- **TCM regression:** TCM's files aren't changed outside WP-T. After WP-T, `lint_content.py` and
  `qa.py` run on an existing episode and give the same result as before.
- **Docs:** a test checks that every `sw` command and file path named in `docs/` exists.
