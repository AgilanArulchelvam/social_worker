"""Research checks (`sw research check`): every claim traces to recorded sources.

The rules are in docs/RESEARCH_STANDARD.md. In short:
  * every claim cites at least one source, and every cited source exists;
  * every source has a word-for-word excerpt; when its page text is archived, the excerpt is in it;
  * a quotation's exact words are in the excerpt of a source it cites;
  * a statistic has a primary or official source, or two independent ones;
  * a high-stakes claim (statistic, quotation, allegation, casualty) has two independent sources,
    or is marked single_source so the script words it as one source's report;
  * research.md is filled in.
Errors block `sw record <id> research`. Warnings (an unused source, a disputed claim, an archive
missing) are printed for Claude and the creator to review.
"""
from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

from . import config as cfg
from .jsonio import read_json

HIGH_STAKES = {"statistic", "quotation", "allegation", "casualty"}
FIRST_HAND = {"primary", "official"}
FILL = re.compile(r"^\s*FILL\b", re.M)

RESEARCH_TEMPLATE = """# Research: {title}

<!-- Claude fills every section from claims.json and sources.json, then runs
     `sw research check {id}` and `sw record {id} research`. Remove the FILL markers. -->

## Central question
FILL

## Timeline
FILL: dated events, each with its claim id (C1, C2, ...).

## Key facts
FILL: each with its claim id.

## People and organisations
FILL

## Places
FILL

## Conflicting accounts
FILL: what sources disagree on, and what the script says as a result.

## Context
FILL

## Unresolved questions and limits
FILL: what couldn't be verified, paywalls, pages that couldn't be fetched.
"""

SOURCES_TEMPLATE = {"_about": "One entry per source. excerpt: words copied from the source, word for word.",
                    "sources": []}
CLAIMS_TEMPLATE = {"_about": "One entry per factual claim the script makes.", "claims": []}


@dataclass
class Report:
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    @property
    def ok(self) -> bool:
        return not self.errors


def normalise(text: str) -> str:
    """Compare text the way a reader would: unify quotes, dashes and spacing, ignore case."""
    text = unicodedata.normalize("NFKC", text)
    for a, b in (("‘", "'"), ("’", "'"), ("“", '"'), ("”", '"'),
                 ("–", "-"), ("—", "-"), (" ", " ")):
        text = text.replace(a, b)
    return re.sub(r"\s+", " ", text).strip().lower()


def independent_count(ids: list[str], sources: dict[str, dict]) -> int:
    """How many independent sources are among ids: one per publisher, and a source that only
    repeats another (derived_from) counts with the one it repeats."""
    groups = set()
    for i in ids:
        s = sources.get(i)
        if not s:
            continue
        root, seen = s, {i}
        while root.get("derived_from") in sources and root["derived_from"] not in seen:
            seen.add(root["derived_from"])
            root = sources[root["derived_from"]]
        groups.add(normalise(root["publisher"]))
    return len(groups)


def check(research_dir: Path) -> Report:
    """Check an episode's research/ folder. Never raises for content problems: it reports them."""
    r = Report()
    d = Path(research_dir)
    data = {}
    for name in ("sources", "claims"):
        p = d / f"{name}.json"
        if not p.exists():
            r.errors.append(f"missing research/{name}.json")
            continue
        try:
            data[name] = read_json(p)
            cfg.validate(name, data[name])
        except cfg.ConfigError as e:
            r.errors.append(str(e))
            data.pop(name, None)
        except ValueError as e:
            r.errors.append(f"research/{name}.json is not valid JSON: {e}")
            data.pop(name, None)
    md = d / "research.md"
    if not md.exists():
        r.errors.append("missing research/research.md")
    elif FILL.search(md.read_text(encoding="utf-8")):
        r.errors.append(f"research/research.md still has {len(FILL.findall(md.read_text(encoding='utf-8')))} FILL section(s)")
    if "sources" not in data or "claims" not in data:
        return r

    sources: dict[str, dict] = {}
    for s in data["sources"]["sources"]:
        if s["id"] in sources:
            r.errors.append(f"{s['id']}: duplicate source id")
        sources[s["id"]] = s
    for s in sources.values():
        if s.get("derived_from") and s["derived_from"] not in sources:
            r.errors.append(f"{s['id']}: derived_from {s['derived_from']} is not a source")
        if s.get("archive"):
            a = d / s["archive"]
            if not a.exists():
                r.errors.append(f"{s['id']}: archive {s['archive']} is missing")
            elif normalise(s["excerpt"]) not in normalise(a.read_text(encoding="utf-8", errors="replace")):
                r.errors.append(f"{s['id']}: excerpt is not in its archived page text ({s['archive']})")
        else:
            r.warnings.append(f"{s['id']}: no archived page text, so its excerpt can't be checked word for word")

    used = set()
    seen_claims = set()
    for c in data["claims"]["claims"]:
        cid, kind, ids = c["id"], c["type"], c["sources"]
        if cid in seen_claims:
            r.errors.append(f"{cid}: duplicate claim id")
        seen_claims.add(cid)
        if not ids:
            r.errors.append(f"{cid}: no source")
            continue
        unknown = [i for i in ids if i not in sources]
        if unknown:
            r.errors.append(f"{cid}: cites unknown source(s) {', '.join(unknown)}")
        known = [i for i in ids if i in sources]
        used.update(known)
        n_indep = independent_count(known, sources)
        if kind == "quotation":
            q = c.get("quote")
            if not q:
                r.errors.append(f"{cid}: a quotation needs its exact words in \"quote\"")
            elif not any(normalise(q) in normalise(sources[i]["excerpt"]) for i in known):
                r.errors.append(f"{cid}: no cited source's excerpt contains the quoted words")
        if kind == "statistic" and n_indep < 2 and not any(sources[i]["kind"] in FIRST_HAND for i in known):
            if not c.get("single_source"):
                r.errors.append(f"{cid}: a statistic needs a primary or official source, or two independent ones "
                                "(or mark it single_source and word it as that source's figure)")
        if kind in HIGH_STAKES and n_indep < 2 and not c.get("single_source"):
            r.errors.append(f"{cid}: high-stakes {kind} has {n_indep} independent source(s): "
                            "add one, or mark it single_source and word it as one source's report")
        if c.get("single_source") and n_indep >= 2:
            r.warnings.append(f"{cid}: marked single_source but has {n_indep} independent sources")
        if c["status"] in ("disputed", "allegation", "unresolved"):
            r.warnings.append(f"{cid}: status {c['status']}: the script must word it that way")
    for i in sorted(set(sources) - used, key=lambda x: int(x[1:])):
        r.warnings.append(f"{i}: not cited by any claim")
    return r


def init(research_dir: Path, *, title: str, ep_id: str) -> list[Path]:
    """Create research/ with the templates; never overwrites. Returns the files created."""
    from .jsonio import write_json_atomic
    d = Path(research_dir)
    d.mkdir(parents=True, exist_ok=True)
    made = []
    for name, content in (("sources.json", SOURCES_TEMPLATE), ("claims.json", CLAIMS_TEMPLATE)):
        if not (d / name).exists():
            write_json_atomic(d / name, content)
            made.append(d / name)
    if not (d / "research.md").exists():
        (d / "research.md").write_text(RESEARCH_TEMPLATE.format(title=title, id=ep_id), encoding="utf-8")
        made.append(d / "research.md")
    return made
