# Visual standard

What every episode's storyboard must hold, and what `sw storyboard check` enforces. The look itself
(palette, type, signature devices, maps, characters, motion) is defined in
[ARCHITECTURE.md](ARCHITECTURE.md) §7–8 and `config/visual_style.json`. The script rules are in
[SCRIPT_STANDARD.md](SCRIPT_STANDARD.md).

The brief's own storyboard field list isn't stored in this repository. The fields below come from
the approved architecture (§5, §7, §8, §9, §10), and each one is required by the schema.

## Files
- `storyboard/<format>.json`, one per format, following `sw/schemas/storyboard.schema.json`.
  Landscape and portrait are storyboarded separately: portrait is never a crop of landscape.
- It names the script version it was made from (`script_version`). A new script version makes the
  storyboard stale until it is updated.

## Scene fields (all required unless marked optional)
| Field | What it holds |
|---|---|
| `id` | `s01_hook` style: two-digit order, then a slug |
| `title` | Short name |
| `paragraphs` | `{from, to}`: the narration paragraphs it covers, numbered as `sw script text <id> --format <f> --numbered` prints them |
| `purpose` | Why the scene exists in the story |
| `setting` | Where it takes place |
| `visual` | What the viewer sees |
| `layout` | How it is arranged in this format's frame |
| `camera` | Push-in (at most 6%), pan, static, and so on |
| `beats` | What happens when: `start`, `end`, a paragraph (`p12`) or a cue (`cue:vote`) |
| `on_screen_text` | Each text with the claims behind it; optional `role` and `hypothetical` |
| `source_cards` | `Source: …` index cards, each with its claims |
| `characters` | Who appears and how: `neutral_figure`, `silhouette`, `name_card` or `crowd` |
| `assets` | Every component, drawing, map, image or sound it needs, marked `exists` or `to_build` |
| `transition_in` | `cut`, `fade`, `match_cut`, `wipe` or `push` |
| `hold_after` | Seconds to hold after the narration (0–6) |
| `illustration` | `true` for an invented example or a reconstruction, which gets an "Illustration" marker |
| `repeat_reason`, `sfx` | Optional: why a layout repeats an earlier episode's; sound effects |

## Rules (each is an error unless marked as a warning)
1. **Valid file.** It matches the schema, so no scene is missing a visual, a layout, a camera, beats
   or any other required field.
2. **Current script.** `script_version` is the latest version of that format's script.
3. **Full coverage.** Scenes cover every narration paragraph exactly once, in order, with no gaps or
   overlaps.
4. **Beats point inside the scene.** A `p<n>` beat is within the scene's paragraphs, and a `cue:`
   beat names a `{#cue}` in them.
5. **Figures on screen are sourced.** On-screen text with a number, a percentage, a month or a
   quotation mark cites a claim (unless it is marked `hypothetical`), and the scene has a source
   card. A quotation shown with `role: quote` uses the claim's exact words.
6. **Assets exist.** An asset marked `exists` is a component defined in `visuals/components/` or a
   file at its `path`. Everything else is `to_build`, and `sw storyboard assets` lists it.
7. **Real places.** An asset with `real_place: true` cites `visual_reference` sources, or gives a
   `generic_reason` and is drawn as an openly generic illustration. It never invents details of a
   real place.
8. **Real people.** No likeness: a silhouette, a name card or a neutral figure only (D6).
9. **Licences.** An existing image, sound effect or music file has its licence recorded.
10. **Warning:** a scene with no assets.

## Production standard: hybrid documentary (6 Dec 2026)
The creator approved this look from the episode 002 look samples (`storyboard/youtube-look.json`,
`scenes/youtube-look.js`) and made it the standard for the whole channel:
- **Palette:** Midnight `#101E27`, Paper `#E8DFCC`, Terracotta `#C85C43`, Ochre `#D1A957`. Ochre
  text on paper uses the darker `#7E611A` (contrast AA). Until the tokens in
  `config/visual_style.json` move to this palette, a scene defines it locally.
- **Dark and light alternate:** cinematic Midnight scenes for hooks and revelations; editorial
  Paper scenes for explanations and history.
- **2D and 2.5D:** maps and diagrams on tilted planes, extruded bars, depth for emphasis.
- **Animate the transformation, not the result:** lines draw themselves, are erased and redrawn;
  numbers count; labels appear only when they are relevant.
- **Never a still frame:** a slow camera move or a parallax field is always running; movement
  explains something or directs attention.
- **Each section its own composition:** no repeated slide layout across a video.
- **Kinetic type** for headlines; serif display headings.
- **Sound:** effects that reinforce key movements, from licensed sources only (D5).

## Limits
- Visual quality, red-focus count, text size and safe zones are checked on rendered frames (WP7,
  WP8), not here.
- Maps come from map data (Natural Earth), not from photos. Disputed borders follow D7.

## Component library (WP5)
- Components live in `visuals/components/`, each a plain script that registers
  `SW.components.<name>`. They take a `ctx` (from `SW.context`) so text never drops below the
  format's minimum, read colours and timings from the tokens, and expose methods that add tweens to a
  timeline at a time the scene gives (a cue), never at a fixed second.
- **Maps:** `indiaMap` and `constituencyMesh` use `visuals/data/india.js`, built by
  `python scripts/mapdata.py` from Natural Earth (public domain) at a pinned commit; the input and
  output hashes are in `visuals/data/manifest.json`. Borders are shown as administered, every
  disputed area involving India is hatched with a dashed edge, and scenes show the map's
  `convention` line on screen (D7). The constituency mesh is illustrative and is labelled so.
- **Places outside India:** `placeMap` uses `visuals/data/places.js` (same build, same Natural Earth
  commit): one real place fitted to a box, neighbours in paper shade, "Borders as administered" on
  screen. Only the outline is real; districts or constituencies are never drawn on it.
- **No invented states** (the creator, 3 Dec 2026): every state on screen is a real one. An example
  ("imagine a state with 10 constituencies") is drawn on a real state's outline with `realState`,
  labelled as an example with imagined lines and numbers. `abstractStates` and `dividedState` are
  not used in episodes.
- **Gallery:** `visuals/gallery/demos.js` holds one demo per component; `frame.html` shows one at
  full size (`frame.html?demo=india_map&format=portrait`).
- **Visual regression:** `node scripts/gallery.mjs` renders every demo in both formats at the middle
  and the end of its run and compares each frame with `visuals/gallery/reference.json` (greyscale
  thumbnails; tolerance `regression.max_mean_diff` in `config/visual_style.json`). It also fails on a
  script error, text under the minimum size, or text outside the platform's safe zone.
  `--update` re-records the reference, and is run only after the creator approves the look;
  `--sheet` writes contact sheets to `output/gallery/`.
