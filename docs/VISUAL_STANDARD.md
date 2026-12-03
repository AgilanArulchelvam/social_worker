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

## Limits
- Visual quality, red-focus count, text size and safe zones are checked on rendered frames (WP7,
  WP8), not here.
- Maps come from map data (Natural Earth), not from photos. Disputed borders follow D7.
