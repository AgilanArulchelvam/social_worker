# Research standard

What every episode's `research/` folder must hold, and what `sw research check` enforces.
The approval rules are in [DECISIONS.md](DECISIONS.md), and the pipeline is described in
[ARCHITECTURE.md](ARCHITECTURE.md) §10.

## Files

| File | What it holds |
|---|---|
| `sources.json` | One entry per source, following the schema `sw/schemas/sources.schema.json`. Each entry has: id (`S1`…), url, title, publisher, author, published date, accessed date, kind, a **word-for-word excerpt**, and optionally `archive` and `derived_from`. |
| `claims.json` | One entry per factual claim the script makes, following `sw/schemas/claims.schema.json`. Each entry has: id (`C1`…), statement, type, status, event date, source ids, `quote`, `single_source`, conflicts, notes. |
| `research.md` | The research report: central question, timeline, key facts, people and organisations, places, conflicting accounts, context, unresolved questions and limits. Each fact names its claim id. |
| `archive/<id>.txt` | The page text of a source as fetched on the accessed date, so its excerpt can be checked word for word. |

Start a new episode's research with `sw research init <episode>`. Check it with `sw research check <episode>`.
`sw record <episode> research` runs the same check and refuses to record while any error is left.

## Kinds of source
- **primary:** the document itself, such as a Bill, an Act, the Constitution or an official record.
- **official:** a government or parliamentary publication about it, such as PIB or Sansad.
- **research:** an independent analysis, such as PRS Legislative Research.
- **news:** a reputable news organisation.
- **reference:** an encyclopaedia or a book.
- **visual_reference:** a source used only to draw something accurately.

Use primary and official sources first, then research and news. Claude's own memory is never a source.

## Rules (each is an error unless marked as a warning)
1. **Every claim cites at least one source**, and every cited source exists in `sources.json`.
2. **Excerpts are real.** Each source's excerpt is copied word for word. When `archive` is set, the
   excerpt must occur in the archived text. The check ignores differences in spacing, case, curly
   quotes and dashes. A source with no archive gets a warning.
3. **Quotations** (`type: quotation`) must give their exact words in `quote`, and those words must
   appear in the excerpt of a source the claim cites.
4. **Statistics** need a primary or official source, or two independent sources.
5. **High-stakes claims** (statistic, quotation, allegation, casualty) need two independent sources,
   or `single_source: true`.
   - A claim marked single-source must be worded in the script as that source's figure or report,
     for example "PRS estimates…" or "according to…".
6. **Independence.** Sources from the same publisher count once. A source that only repeats another
   (`derived_from`, such as a newspaper running a PTI story) counts with the one it repeats.
7. **Status.** A claim whose status is `disputed`, `allegation` or `unresolved` gets a warning: the
   script must word it that way. `sw script check` enforces this from WP3.
8. **Unused sources** get a warning.
9. **`research.md` is filled in**, with no FILL markers left.

## Limits that are recorded, never worked around
- A page that can't be fetched, or is paywalled, goes in research.md under "Unresolved questions and
  limits". Its claims rely on other sources or are dropped.
- A figure seen only in a search summary, with no page read, is not a source. Fetch the page or
  leave the figure out.
- For current events, the facts are checked again before the final approval (G4), and the report
  says what changed.
