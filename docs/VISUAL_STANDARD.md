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
| `illustration` | `true` for an invented example or a reconstruction. Recorded only: no "Illustration" text is shown on screen (the creator, 7 Dec 2026) |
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

### Visual storytelling: events, not slides (7 Dec 2026)
The creator's review of episode 002 draft 2: the look was right but the video "still feels like an
animated presentation". The palette and type above stay; the way scenes are made changes.
- **Process:** narration, then build a visual scene (a place), then show an event happening in it,
  so the viewer understands from the event. Not: narration, find an illustration, add text, animate it.
- **The mute test:** for every sentence, if the narration is muted, can the viewer still follow
  what is happening? If not, the visual explanation is not done.
- **Techniques:** 2.5D environments (dioramas, tilted maps with depth); a cinematic camera that
  travels, enters, follows a moving line and pulls back to reveal; 2D character and object
  animation for human actions and history; geographic transformations (boundaries that move,
  split and squeeze); animated data in place of text; archival-style scenes (paper, desks,
  newspapers, real archive images); kinetic type only for the key statements.
- **Fewer, richer scenes:** about 20 constructed scenes for a long video rather than 60 slides; a
  scene can run across several paragraphs as one continuous event.
- **Invented examples** (a miniature town for packing and cracking) are allowed as openly invented
  places with invented counts asserted in code; they are never presented as a real place.
- **Cinematic visual documentary** (the creator, 7 Dec 2026, the channel direction): the viewer
  should feel they are travelling through the events, not watching a diagram.
  - **Camera experiences:** aerial establishing shots, street-level shots among the people,
    close-ups on what matters, and flythroughs that carry the viewer from one place to the next.
  - **The environment reacts:** what the narration describes changes the place itself (lights,
    crowds, boundaries, buildings), not a label on top of it.
  - **People at human scale:** figures the camera can stand among, not only markers seen from above.
  - **Sound of the place:** ambient sound and effects on actions, under the narration.
  - **Hybrid language:** animated, lit environments for what cannot be filmed; not everything
    photorealistic.
- **3D assets** (7 Dec 2026): free CC0 packs (models, textures, lighting) may be used. Before any
  download, Claude names the pack, its source and licence and waits for the creator's yes; each
  pack lives in its own folder under `visuals/vendor/` with its source and licence recorded in
  `visuals/vendor/manifest.json`. Assets are varied and lit like the rest of the scene, never
  repeated clip-art.
- **The 3D city is stopped** (the creator, 7 Dec 2026, after the v3 sample): it looked like a
  miniature board game; the effort went into the environment rather than making the explanation
  intuitive. Three treatments of the same 20-second cracking explanation are compared before the
  look is chosen: **A** cinematic 2D illustrated (a neighbourhood, its people, then the map),
  **B** physical tabletop (paper map, wooden pieces, strips set down by hand), **C** editorial
  cut-paper illustration. The creator's lean is a cinematic illustrated documentary: illustrated
  locations, stylised characters with expressive movement, clean animated maps, cinematic pans and
  zooms, statistics inside the scene, editorial illustration for history, minimal type; some
  scenes tell the story with no statistics at all. The 3D directions below are kept for the record.
- **3D directions** (the creator, after the 2D town proof, 7 Dec 2026):
  - **Direction A, a cinematic 3D city,** for invented city examples: a lit miniature city
    (three.js) with streets, a river, varied buildings and real shadows, and a camera with real
    perspective that moves along smooth paths. District boundaries are clean overlays that slide
    along the streets. Colour sits on the blocks themselves, never on a sheet floating above them.
  - **Direction B, premium 3D cartography,** for real geographic maps: district regions, subtle
    elevation, clean boundary overlays, controlled colour transitions.
  - **Never:** hand-drawn boundary effects or pencil strokes, repeated clip-art buildings, flat
    paper maps pretending to be cinematic environments.
  - **One focus at a time:** highlight one district at a time (the rest darken); results get their
    own uncluttered screen; labels only for the thing being looked at.
- **Show how it happens, why it happens, and what changes because of it** (the creator, after the
  first 3D sample, 7 Dec 2026): "Don't just show viewers what something looks like."
  - **Say what the symbols are:** the people in an example are visible (figures or voter
    markers in their party colour); buildings stay neutral, so colour always means people.
  - **Before, then change, then consequence:** show the starting state (the original map and its
    result) before changing it, so the viewer watches the change happen to the same people.
  - **Follow the thing that changes:** the camera stays with the community being split or squeezed.
  - **Results come out of the scene:** seat tokens rise from the districts that produced them,
    rather than statistics placed on top.
  - **Vary the camera:** alternate top-down, close and angled views, each chosen for what it shows.
  - **Light for clarity:** keep the mood, but no detail the story needs may sit in shadow.

### Directing a scene: score, stills, six cues (7 Dec 2026)
Adopted from the Animation Director skill the creator supplied (its method only; its files are not
in this repository). Every scene is directed before it is built.
- **The score first:** one page per scene: the shots (one idea per shot; if it needs "and then",
  it is two shots), each shot's single camera move and why, the key frame to render as a still,
  and the hit times (where an action lands and a sound goes with it). Plus the six cues below.
- **Stills before motion:** 3–4 stills per scene, approved by the creator, before any animation is
  polished. A change of light changes everything else, so light is approved first.
- **The six cues,** each scored 0 (missing), 1 (weak) or 2 (directed) on every still; anything
  under 2 on light or clarity is fixed before the creator sees it:
  - **Light:** one key light from the side (never from the camera), a weak fill, a rim from behind;
    warm light with cool shadows (or the reverse); cast and contact shadows; the subject holds the
    strongest contrast. In three.js: shadowed `DirectionalLight` key, `HemisphereLight` fill,
    image-based sky light from the approved HDRI, ACES tone mapping.
  - **Texture:** no surface is a flat fill: CC0 texture maps (colour, normal, roughness) or seeded
    noise in code; one fine grain over the whole frame. Buildings stay neutral in colour.
  - **Depth:** at least foreground, subject and background, overlapping; haze (fog in the sky
    colour) so far things are paler; a 30–45° lens; something near the lens in street-level shots.
  - **Motion:** everything eased; anticipation before a key action and a settle after it; parts
    staggered by a few frames; a hold after an action lands; one camera move per shot that never
    reverses (for a new view, cut); a camera that keeps 1–2% drift instead of stopping dead.
  - **Effects:** something alive in the air (dust, light motes, birds, mist), a soft glow on bright
    things, a light vignette and grain; reaction effects on actions. Never noticed before the subject.
  - **Sound:** room tone of the place under the whole scene; an effect on each main action, on its
    hit time; one loudest moment. Effects 6–10 dB under the voice, room tone 25–30 dB under.
- **Sound effects made in code** (synthesised from the hit list, nothing downloaded) are our own
  work: recorded in the licence list as "generated in-house". Library sounds still need a recorded
  licence (D5).
- **Phone and shot sizes:** change shot size at each cut (wide, medium, close); cut on an action,
  not in a pause; the first second already shows the subject, lit and alive.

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
  disputed area involving India is hatched with a dashed edge, and no convention sentence is shown on screen (D7, changed by the creator on 9 Dec 2026). The constituency mesh is illustrative (no on-screen label since 7 Dec 2026).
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
