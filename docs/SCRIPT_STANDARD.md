# Script standard

What every episode's `script/` folder must hold, and what `sw script check` enforces. The research
rules are in [RESEARCH_STANDARD.md](RESEARCH_STANDARD.md); the approval rules are in
[DECISIONS.md](DECISIONS.md).

## Files and versions
- Each format has its own folder: `script/youtube/`, `script/reel/`, `script/short/`. It holds only
  `v1.md`, `v2.md`, and so on. The latest version is the script.
- `sw script new <episode> --format <format>` creates the next version: a copy of the latest, or the
  format's template for v1. It never overwrites a file.
- A version the creator approved is never edited. Changes go in a new version, which cancels the
  approval until the creator approves again. When an approval is recorded, the hash of every file it
  covers is stored. If an approved version changes, the check names it, and `sw record` refuses.
- Each format has its own hook and structure. A Reel or Short stands alone, keeps every caveat in the
  same video, and ends with a short call to action.

## Style: a simple explainer
Every script explains; it doesn't just narrate. Write for a viewer who has never heard of the
topic (the creator, 3 Dec 2026):
- Open on the news or a puzzle, then explain: what it is, why it happened, what the problem is,
  what is being done about it, what happens next, and the open question.
- **Only the simplest words, easy to say and easy to understand** (the creator, 6 Dec 2026), in
  the narration and on screen: "Yellow party", not "ochre"; "areas of unequal size", not
  "malapportionment". A technical term appears only when the viewer needs it, explained at once.
- Short sentences and everyday words. Explain every term the first time it comes up ("a census,
  the count of everyone in the country"); prefer plain words to legal ones ("agree" for "ratify").
- One idea per scene. A comparison from daily life helps, marked `[hypothetical]`.
- Simple never means loose: every fact keeps its claim tag and its caveats.
- **Don't tell viewers what to think** (the creator, 6 Dec 2026): show how something works, present
  the evidence, explain the competing arguments, and let viewers think for themselves. Where two
  readings of the same numbers are both true (a bigger gap in seats, an unchanged ratio), say both
  and say why they differ.
This is reviewed by the creator at gate G2; the check can't judge it.

## Layout
- Scenes are `## Scene N: title` sections.
- Narration is the text under a `**Voiceover**` line. Paragraphs are separated by blank lines.
- Stage directions are italic lines (`*Visual: …*`) and are never read aloud.
- `sw script text <episode> --format <format>` prints the narration as it will be voiced, with tags
  and cue markers removed.

## Markers (removed before voicing)
- `[C12]`: a claim tag, pointing to `research/claims.json`.
- `[hypothetical]`: the paragraph is an invented example, such as "a school with 1,000 students".
- `{#vote}`: a cue marker, naming the moment a word is spoken so the visuals can follow it. Use
  lowercase letters, digits and `_`, and each name only once per script.

## Rules (each is an error unless marked as a warning)
1. **Facts are tagged.** A paragraph with a number, a percentage, a month or a quotation mark has at
   least one claim tag, or is marked `[hypothetical]`. Every tag points to a claim that exists.
   Source tags (`[S3]`) aren't allowed in a script.
2. **Quotations are exact.** A paragraph citing a quotation claim contains its recorded `quote` word
   for word. The check ignores case, spacing, curly quotes and dashes.
3. **One-source claims are attributed.** A paragraph citing a `single_source` claim names the source's
   publisher (for example "PRS") or says "according to".
4. **Disputed claims sound disputed.** A paragraph citing a `disputed`, `allegation` or `unresolved`
   claim uses reporting words such as "according to", "alleged", "reported" or "says". Claude reviews
   each one, because a word list can't judge tone.
5. **Length.** The narration estimate (words ÷ `config/voice.json` `words_per_minute`) stays within
   the format's `max_seconds` in `config/platforms.json`. Being under `min_seconds` is a warning,
   because visual pauses can make up the rest.
6. **No template text.** No `FILL` markers left.
7. **Warnings:**
   - claims in the research that the YouTube script doesn't use;
   - phrases that make narration read like generated text, such as "delve" or "it's important to
     note";
   - paragraphs with several em dashes.

## Limits
- Names of people and places aren't detected. Claude tags them by hand.
- Numbers written as words ("four Commissions") aren't detected, so they are tagged by hand where
  they are facts.
- A paragraph's tag covers the whole paragraph. Keep a fact and its tag in the same paragraph.
