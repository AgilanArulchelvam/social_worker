"""Paragraph timing from a narration take (WP6 alignment, `sw voice align`).

The narration is read one paragraph after another, with a pause between paragraphs. ffmpeg's
silencedetect lists the pauses; the paragraph breaks are the pauses that best match where each
break should fall if speech were spread evenly over the characters, preferring longer pauses.
Pause-guessing can put a break on a pause inside a paragraph, so pictures arrive before the voice
(creator review, 7 Dec 2026). When a take has a word-timing file next to it (<take>.words.json, a
list of {text, start, end}, e.g. from an ElevenLabs Scribe transcript), paragraphs are timed from
the words instead: each paragraph starts at its first spoken word and ends at its last.

timing.json (audio/<f>/timing.json) holds, in seconds from the start of the narration:
  paragraphs: [{n, start, end}]   scenes: [{id, start, end}]   duration
"""
from __future__ import annotations

import difflib
import json
import re
import subprocess
from pathlib import Path

SILENCE_DB = -35
MIN_SILENCE = 0.18


class AlignError(Exception):
    pass


def silences(path: Path, noise_db: float = SILENCE_DB, min_len: float = MIN_SILENCE) -> list[tuple[float, float]]:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af",
                        f"silencedetect=noise={noise_db}dB:d={min_len}", "-f", "null", "-"],
                       capture_output=True, text=True)
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", r.stderr)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    return list(zip(starts, ends))


def breaks(lengths: list[int], gaps: list[tuple[float, float]], total: float) -> list[tuple[float, float]]:
    """Choose len(lengths)-1 gaps, in order, as paragraph breaks. Cost of a gap for break k: its
    distance from where break k is expected (by character share), minus a bonus for its length."""
    k = len(lengths) - 1
    if k == 0:
        return []
    # gaps that touch the very start or end are lead-in and tail, not breaks
    inner = [g for g in gaps if g[0] > 0.05 and g[1] < total - 0.05]
    if len(inner) < k:
        raise AlignError(f"found {len(inner)} pauses but need {k} paragraph breaks; is this the right take?")
    tot = sum(lengths)
    expect, c = [], 0
    for n in lengths[:-1]:
        c += n
        expect.append(total * c / tot)
    mids = [(a + b) / 2 for a, b in inner]
    cost = lambda i, j: abs(mids[j] - expect[i]) - 4.0 * (inner[j][1] - inner[j][0])
    INF = float("inf")
    S = len(inner)
    best = [[INF] * S for _ in range(k)]
    back = [[-1] * S for _ in range(k)]
    for j in range(S):
        best[0][j] = cost(0, j)
    for i in range(1, k):
        run, arg = INF, -1
        for j in range(S):
            if j - 1 >= 0 and best[i - 1][j - 1] < run:
                run, arg = best[i - 1][j - 1], j - 1
            if run < INF:
                best[i][j] = run + cost(i, j)
                back[i][j] = arg
    j = min(range(S), key=lambda x: best[k - 1][x])
    if best[k - 1][j] == INF:
        raise AlignError("couldn't place the paragraph breaks in order")
    out = []
    for i in range(k - 1, -1, -1):
        out.append(inner[j])
        j = back[i][j]
    return out[::-1]


def paragraph_times(lengths: list[int], path: Path, total: float) -> list[dict]:
    b = breaks(lengths, silences(path), total)
    lead = silences(path)
    start = lead[0][1] if lead and lead[0][0] <= 0.05 else 0.0
    out = []
    for n in range(len(lengths)):
        s = start if n == 0 else b[n - 1][1]
        e = b[n][0] if n < len(b) else total
        out.append({"n": n + 1, "start": round(s, 3), "end": round(e, 3)})
    return out


def scene_times(board: dict, paragraphs: list[dict], total: float) -> list[dict]:
    """A scene runs from its first paragraph's start (the first scene from 0) to the next scene's
    start; the last scene runs to the end of the narration."""
    by_n = {p["n"]: p for p in paragraphs}
    starts = [0.0] + [by_n[s["paragraphs"]["from"]]["start"] for s in board["scenes"][1:]]
    out = []
    for i, s in enumerate(board["scenes"]):
        end = starts[i + 1] if i + 1 < len(starts) else total
        out.append({"id": s["id"], "start": round(starts[i], 3), "end": round(end, 3)})
    return out


def _norm(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def paragraph_times_from_words(texts: list[str], words: list[dict]) -> list[dict]:
    """Paragraph times from word timings. Audio tags such as [calmly] are skipped. The script's words
    and the timed words are matched in order (difflib), so a few differences do not matter, but
    each paragraph must have at least half of its words matched."""
    spoken = [w for w in words if not re.fullmatch(r"\[[^\]]*\]", w["text"].strip()) and _norm(w["text"])]
    mine, owner = [], []
    for i, t in enumerate(texts):
        for w in t.split():
            if _norm(w):
                mine.append(_norm(w)); owner.append(i)
    sm = difflib.SequenceMatcher(None, mine, [_norm(w["text"]) for w in spoken], autojunk=False)
    hit: list[list[dict]] = [[] for _ in texts]
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            hit[owner[a + k]].append(spoken[b + k])
    out = []
    for i, t in enumerate(texts):
        need = len([w for w in t.split() if _norm(w)])
        if len(hit[i]) * 2 < need:
            raise AlignError(f"paragraph {i + 1}: only {len(hit[i])} of {need} words found in the word timings")
        out.append({"n": i + 1, "start": round(hit[i][0]["start"], 3), "end": round(hit[i][-1]["end"], 3)})
    return out


def words_file(take: Path) -> Path:
    return take.with_name(take.name + ".words.json")


def load_words(take: Path) -> list[dict] | None:
    f = words_file(take)
    return json.loads(f.read_text()) if f.exists() else None
