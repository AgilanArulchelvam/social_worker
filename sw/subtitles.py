"""Subtitles from the narration (WP6/WP7, decision D9): `sw subtitles <episode> --format f`.

The words are the approved script's narration (Paragraph.text), never a transcription, so the
captions say exactly what was approved. The times come from audio/<f>/timing.json (`sw voice align`):
each paragraph is cut into short cues at sentence and clause ends, and each cut is placed on a pause
inside the paragraph when the take has enough pauses (sw/align.py `breaks`), otherwise by its share
of the paragraph's characters.

Writes episodes/<ep>/subtitles/<f>.srt and .vtt (YouTube's sidecar file) and, for formats whose
platforms.json `subtitles` is "burned", <f>.ass: the brand style, inside the safe zone, which
scripts/render.mjs burns into the picture. Line length and size are in platforms.json `captions`.
"""
from __future__ import annotations

import re
from pathlib import Path

from . import align
from . import script as scripts
from .jsonio import read_json
from .state import base_format

SENTENCE = re.compile(r"(?<=[.?!])\s+")
CLAUSE = re.compile(r"(?<=[,;:])\s+")
GAP_AFTER = 0.35          # a cue stays up this long into the pause after its paragraph
MIN_CUE = 0.7             # seconds; shorter cuts fall back to character shares
WEAK = {"a", "an", "the", "of", "to", "in", "on", "at", "for", "and", "or", "but", "by", "with", "from", "as",
        "is", "it", "its", "it's", "their", "this", "that", "each", "every", "per", "than", "be", "will", "would"}


class SubtitleError(Exception):
    pass


# ---------- text ----------

def wrap(text: str, chars: int) -> list[str] | None:
    """One line, or two lines of at most `chars`, broken as evenly as possible. None if it can't fit."""
    if len(text) <= chars:
        return [text]
    words = text.split()
    best = None
    for i in range(1, len(words)):
        a, b = " ".join(words[:i]), " ".join(words[i:])
        if len(a) <= chars and len(b) <= chars:
            score = abs(len(a) - len(b))
            if a[-1] in ",;:.?!":
                score -= 12                     # break where the voice pauses
            if words[i - 1].lower() in WEAK or words[i - 1][0].isdigit():
                score += 10                     # don't strand "the" or "50" at a line end
            if best is None or score < best[0]:
                best = (score, [a, b])
    return best[1] if best else None


def _by_words(text: str, chars: int) -> list[str]:
    """Split a clause that is too long for one cue into roughly equal word runs."""
    words = text.split()
    n = -(-len(text) // (2 * chars))
    while True:
        per = -(-len(words) // n)
        parts = [" ".join(words[i:i + per]) for i in range(0, len(words), per)]
        if all(wrap(p, chars) for p in parts):
            return parts
        n += 1


def chunks(text: str, chars: int) -> list[str]:
    """Cut a paragraph into cue texts of at most two lines of `chars`: whole sentences when they
    fit, else clauses joined while they fit, else even word runs."""
    out: list[str] = []
    for sentence in SENTENCE.split(" ".join(text.split())):
        if not sentence:
            continue
        if wrap(sentence, chars):
            out.append(sentence)
            continue
        cur = ""
        for clause in CLAUSE.split(sentence):
            joined = f"{cur} {clause}".strip()
            if wrap(joined, chars):
                cur = joined
                continue
            if cur:
                out.append(cur)
            if wrap(clause, chars):
                cur = clause
            else:
                out.extend(_by_words(clause, chars))
                cur = ""
        if cur:
            out.append(cur)
    return out


# ---------- timing ----------

def place(texts: list[str], start: float, end: float, gaps: list[tuple[float, float]]) -> list[tuple[float, float]]:
    """Start and end of each cue in a paragraph spoken from start to end. gaps: pauses (absolute
    seconds) inside the paragraph. A cut goes on a pause when the take has one per cut."""
    lens = [len(t) for t in texts]
    dur = end - start
    cuts: list[float] | None = None
    if len(texts) > 1:
        inner = [(a - start, b - start) for a, b in gaps if a > start and b < end]
        try:
            cuts = [start + (a + b) / 2 for a, b in align.breaks(lens, inner, dur)]
        except align.AlignError:
            cuts = None
        if cuts:
            edges = [start, *cuts, end]
            if any(edges[i + 1] - edges[i] < MIN_CUE for i in range(len(edges) - 1)):
                cuts = None
        if cuts is None:
            tot, c, cuts = sum(lens), 0, []
            for n in lens[:-1]:
                c += n
                cuts.append(start + dur * c / tot)
    edges = [start, *(cuts or []), end]
    return [(edges[i], edges[i + 1]) for i in range(len(texts))]


def build(paragraphs: list[str], timing: dict, chars: int, gaps: list[tuple[float, float]] | None = None) -> list[dict]:
    """Cues [{start, end, lines}] for the narration paragraphs, timed by timing.json."""
    times = timing["paragraphs"]
    if len(times) != len(paragraphs):
        raise SubtitleError(f"timing.json has {len(times)} paragraphs, the script {len(paragraphs)}: run `sw voice align` again")
    cues: list[dict] = []
    for text, t in zip(paragraphs, times):
        parts = chunks(text, chars)
        for part, (a, b) in zip(parts, place(parts, t["start"], t["end"], gaps or [])):
            cues.append({"start": a, "end": b, "lines": wrap(part, chars)})
    for i, c in enumerate(cues):                  # hold into the pause, never over the next cue
        nxt = cues[i + 1]["start"] if i + 1 < len(cues) else timing["duration"]
        c["end"] = round(min(c["end"] + GAP_AFTER, nxt), 3)
        c["start"] = round(c["start"], 3)
    return cues


def take_gaps(timing: dict, takes_dir: Path) -> list[tuple[float, float]]:
    """Every pause in the chosen takes, in seconds from the start of the narration."""
    out = []
    for t in timing["takes"]:
        f = takes_dir / t["file"]
        if f.exists():
            out += [(a + t["offset"], b + t["offset"]) for a, b in align.silences(f, min_len=0.12)]
    return out


# ---------- files ----------

def _clock(s: float, sep: str) -> str:
    ms = int(round(s * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    sec, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{sec:02}{sep}{ms:03}"


def srt(cues: list[dict]) -> str:
    return "".join(f"{i}\n{_clock(c['start'], ',')} --> {_clock(c['end'], ',')}\n" + "\n".join(c["lines"]) + "\n\n"
                   for i, c in enumerate(cues, 1))


def vtt(cues: list[dict]) -> str:
    return "WEBVTT\n\n" + "".join(f"{_clock(c['start'], '.')} --> {_clock(c['end'], '.')}\n" + "\n".join(c["lines"]) + "\n\n"
                                  for c in cues)


def _ass_colour(hex_rgb: str, alpha: int = 0) -> str:
    r, g, b = hex_rgb[1:3], hex_rgb[3:5], hex_rgb[5:7]
    return f"&H{alpha:02X}{b}{g}{r}".upper()


def ass(cues: list[dict], *, width: int, height: int, zone: dict, cap: dict, colours: dict) -> str:
    """Burned-in captions: paper text on a night box, bottom-centred in the safe zone."""
    t = lambda s: f"{int(s // 3600)}:{int(s % 3600 // 60):02}:{s % 60:05.2f}"
    style = (f"Style: Caption,{cap['font']},{cap['size_px']},{_ass_colour(colours['paper'])},{_ass_colour(colours['paper'])},"
             f"{_ass_colour(colours['night'], 0)},{_ass_colour(colours['night'], 0x30)},0,0,0,0,100,100,0,0,3,"
             f"{cap['box_px']},0,2,{zone['left']},{zone['right']},{cap.get('bottom_px', zone['bottom'] + cap['lift_px'])},1")
    head = ("[Script Info]\nScriptType: v4.00+\nWrapStyle: 2\nScaledBorderAndShadow: yes\n"
            f"PlayResX: {width}\nPlayResY: {height}\n\n[V4+ Styles]\n"
            "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, "
            "Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
            f"Alignment, MarginL, MarginR, MarginV, Encoding\n{style}\n\n[Events]\n"
            "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n")
    return head + "".join(f"Dialogue: 0,{t(c['start'])},{t(c['end'])},Caption,,0,0,0,," + r"\N".join(c["lines"]) + "\n"
                          for c in cues)


def write(ep, fmt: str, root: Path) -> dict:
    """Make the subtitle files for an episode format. Returns {cues, files, longest_line}."""
    timing_path = ep.dir / "audio" / fmt / "timing.json"
    if not timing_path.exists():
        raise SubtitleError(f"no audio/{fmt}/timing.json: run `sw voice align` first")
    timing = read_json(timing_path)
    path = ep.dir / "script" / fmt / f"{timing['script']}.md"
    if not path.exists():
        raise SubtitleError(f"timing.json is for script {timing['script']}, which isn't there")
    platforms = read_json(root / "config" / "platforms.json")["formats"][base_format(fmt)]
    cap = platforms["captions"]
    paras = [p.text for p in scripts.parse(path).paragraphs]
    cues = build(paras, timing, cap["line_chars"], take_gaps(timing, ep.dir / "audio" / fmt / "takes"))
    out = ep.dir / "subtitles"
    out.mkdir(exist_ok=True)
    files = []
    for ext, text in (("srt", srt(cues)), ("vtt", vtt(cues))):
        (out / f"{fmt}.{ext}").write_text(text, encoding="utf-8")
        files.append(f"{fmt}.{ext}")
    if platforms["subtitles"] == "burned":
        colours = read_json(root / "config" / "visual_style.json")["colours"]
        (out / f"{fmt}.ass").write_text(ass(cues, width=platforms["width"], height=platforms["height"],
                                            zone=platforms["safe_zone"], cap=cap, colours=colours), encoding="utf-8")
        files.append(f"{fmt}.ass")
    return {"cues": cues, "files": files, "longest_line": max(len(l) for c in cues for l in c["lines"]),
            "too_wide": too_wide(cues, platforms) if platforms["subtitles"] == "burned" else []}


def too_wide(cues: list[dict], platforms: dict) -> list[str]:
    """Burned lines wider than the safe zone allows (box padding included), measured in the font."""
    from PIL import ImageFont
    cap, zone = platforms["captions"], platforms["safe_zone"]
    room = platforms["width"] - zone["left"] - zone["right"] - 2 * cap["box_px"]
    font = ImageFont.truetype(cap["font_file"], cap["size_px"])
    return [f"{line!r} is {font.getlength(line):.0f} px; the safe zone allows {room}"
            for c in cues for line in c["lines"] if font.getlength(line) > room]
