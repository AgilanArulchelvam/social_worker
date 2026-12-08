"""Narration takes (`sw voice plan|import|check`). Route: the ElevenLabs MCP connector (D2).

The script is split into sections of `section_seconds` (config/voice.json), each a run of whole
script scenes. A section's key is the hash of exactly what is voiced: its text (after the
pronunciation substitutions), the voice, the model and the settings. Claude generates one take per
section through the connector, then imports it:

    sw voice plan   <ep> --format youtube           writes audio/<f>/sections.json, prints what to generate
    sw voice import <ep> --format youtube --section s01 (--file F | --url U) [--flow ID] [--credits N]
    sw voice check  <ep> --format youtube           every section has a take for its current key

Tone directions (eleven_v3/v4 audio tags such as "[serious]") live in voice/<f>.directions.json,
keyed by paragraph number, never in the approved script: they shape delivery, not words, so the
script, its claim checks and the captions stay as approved. A direction changes only its section's key.

Take files live in audio/<f>/takes/ (git-ignored media, D4). Their record, voice/<f>.json, is in git:
for every take, its section, key, file hash, duration, and where it came from (flow id, url), so a
lost file can be fetched again instead of paid for twice. Editing one section's text changes only
that section's key: the other takes are kept and reused. Takes are never deleted or overwritten.
"""
from __future__ import annotations

import re
import shutil
import subprocess
import urllib.request
from dataclasses import dataclass
from pathlib import Path

from . import config as cfg
from . import script as scripts
from .jsonio import hash_obj, now, read_json, sha256_file, write_json_atomic


class VoiceError(Exception):
    pass


TAG_MODELS = {"eleven_v3", "eleven_v4"}            # models that perform audio tags instead of reading them
DIRECTION = re.compile(r"^(\[[a-z][a-z ]{0,30}\] ?)+$")


def check_directions(directions: dict, n_paragraphs: int, model: str) -> list[str]:
    errs = []
    if directions and model not in TAG_MODELS:
        errs.append(f"tone directions need a model that performs them ({', '.join(sorted(TAG_MODELS))}), not {model}")
    for k, v in directions.items():
        if not k.isdigit() or not 1 <= int(k) <= n_paragraphs:
            errs.append(f"direction for paragraph {k}: the script has paragraphs 1-{n_paragraphs}")
        if not DIRECTION.match(v.strip()):
            errs.append(f'direction for paragraph {k} must be tags like "[serious]" or "[curious] [softly]", not {v!r}')
    return errs


@dataclass
class Section:
    id: str
    scenes: list[str]
    first: int          # 1-based paragraph numbers, as `sw script text --numbered`
    last: int
    text: str
    key: str

    @property
    def words(self) -> int:
        return len(self.text.split())


def voiced_text(paragraphs: list[str], pronunciations: dict[str, str]) -> str:
    text = "\n\n".join(paragraphs)
    for word, say in sorted(pronunciations.items(), key=lambda kv: -len(kv[0])):
        text = text.replace(word, say)
    return text


def take_key(text: str, voice: dict) -> str:
    return hash_obj({"text": text, "voice_id": voice["voice_id"], "model": voice["model"],
                     "settings": voice["settings"]})


def split(script_path: Path, voice: dict, directions: dict | None = None) -> list[Section]:
    """Group whole scenes into sections of up to section_seconds max (at words_per_minute), filling
    each before starting the next; a short last section joins the one before if it fits.
    A scene longer than max is split at paragraph boundaries. `directions` maps paragraph numbers
    to tone tags, put in front of that paragraph's voiced text."""
    s = scripts.parse(script_path)
    directions = directions or {}
    errs = check_directions(directions, len(s.paragraphs), voice["model"])
    if errs:
        raise VoiceError("; ".join(errs))
    wpm = voice["words_per_minute"]
    lo, hi = voice["section_seconds"]["min"], voice["section_seconds"]["max"]
    secs = lambda words: words / wpm * 60
    # paragraphs grouped by scene, numbered
    scenes: list[tuple[str, list[tuple[int, str]]]] = []
    for i, p in enumerate(s.paragraphs, 1):
        if not scenes or scenes[-1][0] != p.scene:
            scenes.append((p.scene, []))
        scenes[-1][1].append((i, p.text))
    # break scenes longer than max into chunks
    units: list[tuple[str, list[tuple[int, str]]]] = []
    for name, paras in scenes:
        chunk: list[tuple[int, str]] = []
        for n, t in paras:
            if chunk and secs(sum(len(x.split()) for _, x in chunk) + len(t.split())) > hi:
                units.append((name, chunk))
                chunk = []
            chunk.append((n, t))
        units.append((name, chunk))
    groups: list[list[tuple[str, list[tuple[int, str]]]]] = []
    for u in units:
        words = lambda g: sum(len(t.split()) for _, ps in g for _, t in ps)
        if groups and secs(words(groups[-1]) + words([u])) <= hi:     # fill each take up to max: fewer joins
            groups[-1].append(u)
        else:
            groups.append([u])
    # a short last group joins the one before if it fits
    if len(groups) > 1:
        w = lambda g: sum(len(t.split()) for _, ps in g for _, t in ps)
        if secs(w(groups[-1])) < lo and secs(w(groups[-2]) + w(groups[-1])) <= hi:
            groups[-2].extend(groups.pop())
    out = []
    for k, g in enumerate(groups, 1):
        paras = [(n, t) for _, ps in g for n, t in ps]
        text = voiced_text([(directions[str(n)].strip() + " " + t) if str(n) in directions else t
                            for n, t in paras], voice["pronunciations"])
        names = list(dict.fromkeys(name for name, _ in g))
        out.append(Section(f"s{k:02d}", names, paras[0][0], paras[-1][0], text, take_key(text, voice)))
    return out


# ---------- files ----------
def paths(ep, fmt):
    return {"takes": ep.dir / "audio" / fmt / "takes", "sections": ep.dir / "audio" / fmt / "sections.json",
            "record": ep.dir / "voice" / f"{fmt}.json", "directions": ep.dir / "voice" / f"{fmt}.directions.json"}


def load_directions(ep, fmt, script_name: str) -> dict:
    p = paths(ep, fmt)["directions"]
    if not p.exists():
        return {}
    d = read_json(p)
    if d.get("script") != script_name:
        raise VoiceError(f"{p.name} was written for script {d.get('script')}, but the latest is {script_name}: update it")
    return d["paragraphs"]


def load_record(ep, fmt) -> dict:
    p = paths(ep, fmt)["record"]
    return read_json(p) if p.exists() else {"_about": "Narration takes (sw/voice.py). Media files are in audio/, outside git.",
                                            "format": fmt, "takes": []}


def plan(ep, fmt) -> list[Section]:
    voice = cfg.load(ep.root, "voice")
    if not voice["voice_id"] or not voice["model"]:
        raise VoiceError("config/voice.json needs voice_id and model (decision D1)")
    path = scripts.latest(ep.dir / "script" / fmt)
    if path is None:
        raise VoiceError(f"no {fmt} script")
    secs = split(path, voice, load_directions(ep, fmt, path.stem))
    write_json_atomic(paths(ep, fmt)["sections"], {
        "script": path.name, "voice_id": voice["voice_id"], "model": voice["model"],
        "sections": [{"id": s.id, "scenes": s.scenes, "paragraphs": {"from": s.first, "to": s.last},
                      "words": s.words, "chars": len(s.text), "key": s.key, "text": s.text} for s in secs]})
    return secs


def duration(path: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                       capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        raise VoiceError(f"{path.name} is not a readable audio file: {r.stderr.strip()[:200]}") from None


def import_take(ep, fmt, section_id: str, *, file: Path | None = None, url: str | None = None,
                flow_id: str | None = None, credits: float | None = None, note: str = "") -> dict:
    """Copy a generated take into audio/<f>/takes/ and record it. Refuses a take for a section
    whose key it doesn't match, and never overwrites an existing take file."""
    voice = cfg.load(ep.root, "voice")
    secs = {s.id: s for s in plan(ep, fmt)}
    if section_id not in secs:
        raise VoiceError(f"no section {section_id}: {', '.join(secs)}")
    sec = secs[section_id]
    p = paths(ep, fmt)
    p["takes"].mkdir(parents=True, exist_ok=True)
    rec = load_record(ep, fmt)
    n = 1 + sum(1 for t in rec["takes"] if t["section"] == section_id and t["key"] == sec.key)
    dest = p["takes"] / f"{section_id}-{sec.key[:12]}-t{n}.mp3"
    if dest.exists():
        raise VoiceError(f"{dest.name} already exists")
    tmp = dest.with_suffix(".part")
    if file:
        shutil.copyfile(file, tmp)
    elif url:
        with urllib.request.urlopen(url, timeout=120) as r:
            tmp.write_bytes(r.read())
    else:
        raise VoiceError("give --file or --url")
    try:
        secs_long = duration(tmp)
    except VoiceError:
        tmp.unlink()
        raise
    tmp.rename(dest)
    entry = {"section": section_id, "take": n, "key": sec.key, "file": dest.name, "sha256": sha256_file(dest),
             "seconds": round(secs_long, 3), "chars": len(sec.text), "voice_id": voice["voice_id"],
             "model": voice["model"], "provider": "elevenlabs-mcp", "flow_id": flow_id,
             "url": url.split("?")[0] if url else None,   # signed query strings are credentials: never stored
             "credits": credits, "imported": now(), "note": note}
    rec["takes"].append(entry)
    write_json_atomic(p["record"], rec)
    return entry


def align_takes(ep, fmt) -> dict:
    """Paragraph and scene times for the chosen takes, joined end to end (audio/<f>/timing.json)."""
    from . import align
    secs, use, problems = chosen(ep, fmt)
    if problems:
        raise VoiceError("; ".join(problems))
    path = scripts.latest(ep.dir / "script" / fmt)
    paras = scripts.parse(path).paragraphs
    takes_dir = paths(ep, fmt)["takes"]
    out, offset, files = [], 0.0, []
    for s in secs:
        t = use[s.id]
        lens = [len(p.text) for p in paras[s.first - 1:s.last]]
        words = align.load_words(takes_dir / t["file"])
        try:
            if words is not None:
                times = align.paragraph_times_from_words([p.text for p in paras[s.first - 1:s.last]], words)
            else:
                times = align.paragraph_times(lens, takes_dir / t["file"], t["seconds"])
        except align.AlignError as e:
            raise VoiceError(f"{s.id}: {e}") from None
        for p in times:
            out.append({"n": s.first + p["n"] - 1, "start": round(p["start"] + offset, 3), "end": round(p["end"] + offset, 3)})
        files.append({"section": s.id, "file": t["file"], "offset": round(offset, 3), "seconds": t["seconds"],
                      "timed_by": "words" if words is not None else "pauses"})
        offset += t["seconds"]
    board = read_json(ep.dir / "storyboard" / f"{fmt}.json")
    timing = {"_about": "Derived by `sw voice align` from the chosen takes (sw/align.py). Seconds from the start.",
              "script": path.stem, "duration": round(offset, 3), "takes": files, "paragraphs": out,
              "scenes": align.scene_times(board, out, offset)}
    write_json_atomic(ep.dir / "audio" / fmt / "timing.json", timing)
    return timing


def chosen(ep, fmt) -> tuple[list[Section], dict[str, dict], list[str]]:
    """The take used for each section (the latest imported for its current key), and problems."""
    secs = plan(ep, fmt)
    rec = load_record(ep, fmt)
    takes_dir = paths(ep, fmt)["takes"]
    use, problems = {}, []
    for s in secs:
        mine = [t for t in rec["takes"] if t["section"] == s.id and t["key"] == s.key]
        if not mine:
            problems.append(f"{s.id} ({', '.join(s.scenes)}): no take for its current text ({len(s.text)} characters)")
            continue
        t = mine[-1]
        f = takes_dir / t["file"]
        if not f.exists():
            problems.append(f"{s.id}: {t['file']} is recorded but missing; fetch it again from flow {t['flow_id']} "
                            f"or {t['url']} (don't regenerate)")
        elif sha256_file(f) != t["sha256"]:
            problems.append(f"{s.id}: {t['file']} has changed since it was imported")
        else:
            use[s.id] = t
    return secs, use, problems
