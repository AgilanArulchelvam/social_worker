"""Scripts (`sw script new|check|text`): versions, claim tags, cue markers and the script checks.

The rules are in docs/SCRIPT_STANDARD.md. In short:
  * each format's script lives in script/<format>/v<n>.md; a version is never overwritten, and a
    version the creator approved must stay exactly as approved (changes go in v<n+1>);
  * narration is the text under "**Voiceover**" in each "## Scene" section;
  * claim tags [C12] point to research/claims.json; cue markers {#vote} name a moment for the
    visuals; both are removed before voicing;
  * a paragraph with a number, a date, a percentage or a quotation carries a claim tag, unless it
    is marked [hypothetical];
  * a paragraph citing a single-source claim names the source or says "according to";
  * a paragraph citing a disputed, alleged or unresolved claim is worded that way;
  * a quotation is given in the exact words recorded in the research;
  * the estimated length fits the format's limits.
Errors block `sw record <id> script --format <f>`. Warnings (unused claims, phrases that read like
generated text) are printed for Claude and the creator to review.
"""
from __future__ import annotations

import os
import re
from dataclasses import dataclass, field
from pathlib import Path

from .jsonio import read_json, sha256_file
from .research import Report, normalise
from .state import base_format

VERSION_FILE = re.compile(r"^v([1-9][0-9]*)\.md$")
SCENE = re.compile(r"^##\s+(.+?)\s*$")
VOICEOVER = re.compile(r"^\*\*Voiceover\*\*\s*$")
CLAIM_TAG = re.compile(r"\[(C[0-9]+)\]")
SOURCE_TAG = re.compile(r"\[(S[0-9]+)\]")
CUE = re.compile(r"\{#([^}]*)\}")
CUE_NAME = re.compile(r"^[a-z][a-z0-9_]*$")
HYPOTHETICAL = "[hypothetical]"

MONTHS = ("january", "february", "march", "april", "may", "june", "july", "august", "september",
          "october", "november", "december")
FACT_MARKERS = (
    ("a number", re.compile(r"\d")),
    ("a percentage", re.compile(r"%|\bper ?cent\b", re.I)),
    ("a date", re.compile(r"\b(" + "|".join(m for m in MONTHS if m != "may") + r")\b", re.I)),
    ("a quotation", re.compile(r"[\"“”]")),
)
# Wording that marks a claim as a report rather than settled fact (rule: disputed / allegation).
HEDGES = ("according to", "reported", "reports", "reportedly", "alleged", "allegedly", "allegation",
          "claims", "claimed", "says", "said", "disputed", "unconfirmed", "not confirmed",
          "not verified", "estimates", "may have", "might")
# Phrases that make narration read like generated text. Warnings only: Claude and the creator judge.
AI_PHRASES = ("delve", "tapestry", "testament to", "in today's", "fast-paced", "ever-evolving",
              "it's important to note", "it is important to note", "it's worth noting",
              "navigate the complexities", "plays a crucial role", "plays a pivotal role",
              "a pivotal moment", "in conclusion", "furthermore", "moreover", "landscape of",
              "realm of", "unlock", "embark", "game-changer", "intricate", "multifaceted",
              "underscores", "showcasing", "seamless", "robust", "at its core", "let's dive")

TEMPLATES = {
    "youtube": """# {title} (YouTube script, v{n})

- **Claim tags:** `[C#]` refers to `research/claims.json`. `[hypothetical]` marks an invented example.
- **Narration:** read only the lines under "Voiceover".

---

## Scene 1: The hook

*Visual: FILL*

**Voiceover**

FILL
""",
    "reel": """# {title} (Reel script, v{n})

- **Claim tags:** `[C#]` refers to `research/claims.json`.
- **Narration:** read only the lines under "Voiceover". Stands alone; keeps every caveat; ends with
  a short call to action.

---

## Scene 1: Hook (first 2 seconds)

*Visual: FILL*

**Voiceover**

FILL

## Scene 2: The point

*Visual: FILL*

**Voiceover**

FILL

## Scene 3: Call to action

*Visual: FILL*

**Voiceover**

FILL
""",
}
TEMPLATES["short"] = TEMPLATES["reel"].replace("(Reel script", "(Short script")


@dataclass
class Paragraph:
    scene: str
    line: int                 # 1-based line of its first line in the file
    raw: str
    claims: list[str]
    cues: list[str]
    hypothetical: bool

    @property
    def text(self) -> str:
        """What the narrator says: tags and cue markers removed."""
        return clean(self.raw)


@dataclass
class Script:
    path: Path
    scenes: list[str] = field(default_factory=list)
    paragraphs: list[Paragraph] = field(default_factory=list)
    stray_source_tags: list[tuple[int, str]] = field(default_factory=list)

    @property
    def words(self) -> int:
        return sum(len(p.text.split()) for p in self.paragraphs)

    def narration(self, numbered: bool = False) -> str:
        """The narration, scene by scene, as the voice will read it. numbered: prefix each paragraph
        with [p<n>], the numbers storyboards use."""
        out, last = [], None
        for i, p in enumerate(self.paragraphs, 1):
            if p.scene != last:
                out.append(f"## {p.scene}")
                last = p.scene
            out.append(f"[p{i}] {p.text}" if numbered else p.text)
        return "\n\n".join(out) + "\n"


def clean(raw: str) -> str:
    t = CLAIM_TAG.sub("", raw).replace(HYPOTHETICAL, "")
    t = CUE.sub("", t)
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r" +([.,;:!?])", r"\1", t)
    return "\n".join(line.strip() for line in t.splitlines()).strip()


def parse(path: Path) -> Script:
    """Read a script file: scenes, and the narration paragraphs under each **Voiceover**."""
    s = Script(Path(path))
    scene, in_voice, buf, start = None, False, [], 0

    def flush():
        nonlocal buf
        if buf and scene is not None:
            raw = "\n".join(buf)
            s.paragraphs.append(Paragraph(scene, start, raw, CLAIM_TAG.findall(raw), CUE.findall(raw),
                                          HYPOTHETICAL in raw))
        buf = []

    for n, line in enumerate(Path(path).read_text(encoding="utf-8").splitlines(), 1):
        m = SCENE.match(line)
        if m or line.startswith("# ") or line.strip() == "---":
            flush()
            in_voice = False
            if m:
                scene = m.group(1)
                s.scenes.append(scene)
            continue
        if VOICEOVER.match(line):
            flush()
            in_voice = scene is not None
            continue
        if not in_voice:
            continue
        if not line.strip():
            flush()
            continue
        if line.lstrip().startswith("*") and not line.lstrip().startswith("**"):
            flush()                                  # an italic stage direction ends the narration
            in_voice = False
            continue
        if not buf:
            start = n
        buf.append(line)
        for t in SOURCE_TAG.findall(line):
            s.stray_source_tags.append((n, t))
    flush()
    return s


# ---------- versions ----------
def versions(fmt_dir: Path) -> list[tuple[int, Path]]:
    d = Path(fmt_dir)
    if not d.is_dir():
        return []
    found = [(int(m.group(1)), p) for p in d.iterdir() if (m := VERSION_FILE.match(p.name))]
    return sorted(found)


def latest(fmt_dir: Path) -> Path | None:
    v = versions(fmt_dir)
    return v[-1][1] if v else None


def new_version(fmt_dir: Path, *, fmt: str, title: str) -> Path:
    """Create v<n+1>.md: a copy of the latest version, or the format's template for v1.
    Never overwrites a file."""
    d = Path(fmt_dir)
    d.mkdir(parents=True, exist_ok=True)
    v = versions(d)
    n = v[-1][0] + 1 if v else 1
    if v:
        text = v[-1][1].read_text(encoding="utf-8")
        text = re.sub(r"(\(\w+ script, v)[0-9]+(\))", rf"\g<1>{n}\2", text, count=1)
    else:
        text = TEMPLATES[base_format(fmt)].format(title=title, n=n)
    path = d / f"v{n}.md"
    fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)     # fails if it exists
    with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)
    return path


def approved_changes(fmt_dir: Path, approval: dict | None, episode_dir: Path) -> list[str]:
    """Approved version files that are now missing or different. An approval stores the hash of
    every file it covered ("files"); approvals recorded before WP3 don't, and are skipped."""
    if not approval or "files" not in approval:
        return []
    d = Path(fmt_dir)
    out = []
    for rel, h in approval["files"].items():
        p = Path(episode_dir) / rel
        if p.parent != d:
            continue
        if not p.exists():
            out.append(f"{p.name} was approved and has been deleted")
        elif sha256_file(p) != h:
            out.append(f"{p.name} was approved and has been changed: restore it (git checkout) and make "
                       f"the change in a new version (`sw script new`)")
    return out


# ---------- the check ----------
def _named_source(p_text: str, claim: dict, sources: dict) -> bool:
    t = normalise(p_text)
    if "according to" in t:
        return True
    for sid in claim["sources"]:
        pub = sources.get(sid, {}).get("publisher", "")
        words = [w for w in re.findall(r"[\w']+", pub) if len(w) >= 3 and w.lower() not in ("the", "and")]
        if normalise(pub) in t or (words and re.search(rf"\b{re.escape(words[0].lower())}\b", t)):
            return True
    return False


def check(script_path: Path, research_dir: Path, *, fmt: str, limits: dict | None = None,
          wpm: float | None = None) -> tuple[Report, Script | None]:
    """Check one script version against the research. limits: the format's platform entry
    (min_seconds / max_seconds); wpm: narration speed for the length estimate."""
    r = Report()
    p = Path(script_path)
    if not p.exists():
        r.errors.append(f"missing {p.name}")
        return r, None
    if not VERSION_FILE.match(p.name):
        r.errors.append(f"{p.name}: script files are named v<n>.md")
    s = parse(p)
    if not s.paragraphs:
        r.errors.append("no narration: put it under a **Voiceover** line in a '## Scene' section")
        return r, s
    if re.search(r"^\s*FILL\b", p.read_text(encoding="utf-8"), re.M):
        r.errors.append("still has FILL markers")

    claims, sources = {}, {}
    try:
        claims = {c["id"]: c for c in read_json(Path(research_dir) / "claims.json")["claims"]}
        sources = {x["id"]: x for x in read_json(Path(research_dir) / "sources.json")["sources"]}
    except (OSError, ValueError, KeyError) as e:
        r.errors.append(f"can't read the research: {e}")

    for line, tag in s.stray_source_tags:
        r.errors.append(f"line {line}: [{tag}] is a source tag; the script cites claims ([C#])")

    cues_seen: dict[str, int] = {}
    used = set()
    for para in s.paragraphs:
        where = f"line {para.line} ({para.scene})"
        snippet = para.text[:60] + ("…" if len(para.text) > 60 else "")
        for cue in para.cues:
            if not CUE_NAME.match(cue):
                r.errors.append(f"{where}: cue {{#{cue}}} must be lowercase letters, digits and _")
            elif cue in cues_seen:
                r.errors.append(f"{where}: cue {{#{cue}}} is already used on line {cues_seen[cue]}")
            else:
                cues_seen[cue] = para.line
        unknown = [c for c in para.claims if c not in claims]
        if claims and unknown:
            r.errors.append(f"{where}: unknown claim(s) {', '.join(unknown)}")
        used.update(para.claims)
        if not para.claims and not para.hypothetical:
            found = [name for name, rx in FACT_MARKERS if rx.search(para.text)]
            if found:
                r.errors.append(f"{where}: has {' and '.join(found)} but no claim tag "
                                f"(tag it, or mark an invented example [hypothetical]): \"{snippet}\"")
        for cid in para.claims:
            c = claims.get(cid)
            if not c:
                continue
            t = normalise(para.text)
            if c["type"] == "quotation" and c.get("quote") and normalise(c["quote"]) not in t:
                r.errors.append(f"{where}: {cid} is a quotation; use its exact words: \"{c['quote']}\"")
            if c.get("single_source") and not _named_source(para.text, c, sources):
                pubs = ", ".join(sorted({sources[i]["publisher"] for i in c["sources"] if i in sources}))
                r.errors.append(f"{where}: {cid} rests on one source; name it ({pubs}) or say "
                                f"\"according to\": \"{snippet}\"")
            if c["status"] in ("disputed", "allegation", "unresolved") and not any(h in t for h in HEDGES):
                r.errors.append(f"{where}: {cid} is {c['status']}; word it that way (for example "
                                f"\"according to\", \"alleged\", \"reported\"): \"{snippet}\"")
        low = para.text.lower()
        for phrase in AI_PHRASES:
            if re.search(rf"\b{re.escape(phrase)}", low):
                r.warnings.append(f"{where}: \"{phrase}\" reads like generated text")
        if para.text.count("—") >= 2:
            r.warnings.append(f"{where}: several em dashes; spoken narration reads better in short sentences")

    unused = sorted(set(claims) - used, key=lambda x: int(x[1:]))
    if unused and fmt == "youtube":
        r.warnings.append(f"claims not used by this script: {', '.join(unused)}")

    if wpm:
        seconds = s.words / wpm * 60
        lo, hi = (limits or {}).get("min_seconds"), (limits or {}).get("max_seconds")
        if hi and seconds > hi:
            r.errors.append(f"about {seconds:.0f} s of narration at {wpm:g} words a minute; {fmt} allows {hi} s")
        if lo and seconds < lo:
            r.warnings.append(f"about {seconds:.0f} s of narration; {fmt} needs at least {lo} s "
                              "(visual pauses may make up the rest)")
    return r, s


def check_episode(ep, fmt: str) -> tuple[Report, Script | None]:
    """Check the latest version of an episode's script for one format, with the project's
    platform limits and narration speed, and make sure no approved version was changed."""
    from . import config as cfg
    d = ep.dir / "script" / fmt
    path = latest(d)
    if path is None:
        r = Report()
        r.errors.append(f"no script for {fmt}: `sw script new {ep.id} --format {fmt}`")
        return r, None
    stray = [f.name for f in d.iterdir() if f.is_file() and not VERSION_FILE.match(f.name)]
    limits = cfg.load(ep.root, "platforms")["formats"][base_format(fmt)]
    wpm = cfg.load(ep.root, "voice")["words_per_minute"]
    r, s = check(path, ep.dir / "research", fmt=fmt, limits=limits, wpm=wpm)
    for name in stray:
        r.errors.append(f"script/{fmt}/{name}: only v<n>.md files belong in the script folder")
    r.errors[:0] = approved_changes(d, ep.state["approvals"].get(f"script:{fmt}"), ep.dir)
    return r, s
