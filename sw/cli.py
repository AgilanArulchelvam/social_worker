"""The `sw` command (also `python -m sw`).

  sw new "How a bill becomes law in India" --category parliament [--formats youtube,reel] [--slug ...]
  sw status [episode]
  sw record <episode> <stage> [--format youtube]      check and record a stage Claude wrote by hand
  sw approve <episode> <gate> --note "..."            only after the creator has approved
  sw revoke <episode> <gate> --reason "..."
  sw unlock <episode>
  sw research init <episode>                          create research/ from the templates
  sw research check <episode>                         check sources and claims (docs/RESEARCH_STANDARD.md)
  sw script new <episode> --format youtube            create the next version (v1 from the template)
  sw script check <episode> --format youtube          check the latest version (docs/SCRIPT_STANDARD.md)
  sw script text <episode> --format youtube [--numbered]   print the narration as it will be voiced
  sw storyboard check <episode> --format youtube      check storyboard/<format>.json (docs/VISUAL_STANDARD.md)
  sw storyboard assets <episode> --format youtube     list the assets the storyboard needs
  sw voice plan <episode> --format youtube            split the script into sections; what to generate
  sw voice import <episode> --format youtube --section s01 (--file F | --url U) [--flow ID] [--credits N]
  sw voice check <episode> --format youtube           every section has a take for its current text
  sw voice align <episode> --format youtube           paragraph and scene times from the takes (timing.json)
  (topic shortlists: copy docs/templates/shortlist.md to episodes/_shortlist/<date>.md)
  sw doctor
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from . import config as cfg
from . import doctor, episodes, research, validators
from . import script as scripts
from . import storyboard as boards
from . import voice as voices
from .state import FORMATS, Episode, is_format, StageFailed, StateError, find_episode, stage_key


def _fmt(v: str) -> str:
    if not is_format(v):
        raise argparse.ArgumentTypeError(f"{v!r}: one of {', '.join(FORMATS)}, or a variant like reel-r5")
    return v


def _episodes(root: Path) -> list[Episode]:
    base = root / "episodes"
    return [Episode(d, root) for d in sorted(base.glob("[0-9][0-9][0-9]-*")) if (d / "episode.json").exists()]


def cmd_new(a, root):
    formats = a.formats.split(",") if a.formats else None
    ep = episodes.create(root, a.title, category=a.category, formats=formats, slug=a.slug, source=a.source)
    print(f"created {ep.id}  ({', '.join(ep.formats)})")
    print(f"next: fill episodes/{ep.id}/topic.md, then `sw record {ep.id} topic`")


def cmd_status(a, root):
    eps = [find_episode(root, a.episode)] if a.episode else _episodes(root)
    if not eps:
        print("no episodes yet: sw new \"<title>\" --category <category>")
        return
    for ep in eps:
        print(f"{ep.id}  {ep.info['title']}")
        for f in ep.formats:
            print(f"  {f:8} {ep.phase(f)}")
        if a.episode:
            print("  stages:")
            for key, r in ep.state["stages"].items():
                fresh = "fresh" if ep.is_fresh(key) else ("stale" if r["status"] == "done" else r["status"])
                err = f"  error: {r['error']}" if r.get("error") else ""
                print(f"    {key:22} {fresh:8} attempts {r['attempts']}{err}")
            print("  approvals:")
            for gate in ep.state["approvals"]:
                ok = "valid" if ep.approval_valid(gate) else "LAPSED (changed since approval)"
                print(f"    {gate:22} {ok}")
            c = ep.costs()
            if c["totals"] or c["unknown_entries"]:
                print("  costs:", ", ".join(f"{v:g} {k}" for k, v in c["totals"].items()) or "none recorded",
                      f"(+{c['unknown_entries']} unknown)" if c["unknown_entries"] else "")


def cmd_record(a, root):
    ep = find_episode(root, a.episode)
    if a.stage not in validators.RECORDABLE:
        raise StateError(f"`sw record` is for stages written by hand: {', '.join(validators.RECORDABLE)}. "
                         f"{a.stage} is run by its own command.")
    result = ep.run(a.stage, a.format, validators.RECORDABLE[a.stage])
    print(f"{stage_key(a.stage, a.format)}: {result}   now {', '.join(f'{f} {ep.phase(f)}' for f in ep.formats)}")


def cmd_approve(a, root):
    ep = find_episode(root, a.episode)
    ep.approve(a.gate, by=a.by, note=a.note)
    print(f"approved {a.gate} for {ep.id}")


def cmd_revoke(a, root):
    ep = find_episode(root, a.episode)
    print(f"revoked {a.gate}" if ep.revoke(a.gate, reason=a.reason) else f"{a.gate} wasn't approved")


def cmd_unlock(a, root):
    ep = find_episode(root, a.episode)
    print("unlocked" if ep.unlock() else "wasn't locked")


def cmd_research(a, root):
    ep = find_episode(root, a.episode)
    d = ep.dir / "research"
    if a.action == "init":
        made = research.init(d, title=ep.info["title"], ep_id=ep.id)
        print("\n".join(f"created {p.relative_to(root).as_posix()}" for p in made) or "research/ already set up")
        return 0
    r = research.check(d)
    for w in r.warnings:
        print(f"warn  {w}")
    for e in r.errors:
        print(f"FAIL  {e}")
    print(f"\n{len(r.errors)} error(s), {len(r.warnings)} warning(s)")
    return 0 if r.ok else 1


def cmd_script(a, root):
    ep = find_episode(root, a.episode)
    ep.check_format("script", a.format)
    d = ep.dir / "script" / a.format
    if a.action == "new":
        path = scripts.new_version(d, fmt=a.format, title=ep.info["title"])
        print(f"created {path.relative_to(root).as_posix()}")
        if ep.state["approvals"].get(f"script:{a.format}"):
            print(f"the earlier version stays as approved; this one needs the creator's approval (script:{a.format})")
        return 0
    path = scripts.latest(d)
    if a.action == "text":
        if path is None:
            raise StateError(f"no script for {a.format} yet: sw script new {ep.id} --format {a.format}")
        print(scripts.parse(path).narration(numbered=a.numbered), end="")
        return 0
    r, s = scripts.check_episode(ep, a.format)
    for w in r.warnings:
        print(f"warn  {w}")
    for e in r.errors:
        print(f"FAIL  {e}")
    if s is not None:
        wpm = cfg.load(root, "voice")["words_per_minute"]
        print(f"\n{path.relative_to(root).as_posix()}: {s.words} words, about {s.words / wpm:.1f} min at {wpm:g} words a minute")
    print(f"{len(r.errors)} error(s), {len(r.warnings)} warning(s)")
    return 0 if r.ok else 1


def cmd_storyboard(a, root):
    ep = find_episode(root, a.episode)
    ep.check_format("storyboard", a.format)
    r, b = boards.check_episode(ep, a.format)
    if a.action == "assets":
        if b is None:
            raise StateError("\n".join(r.errors))
        for x in boards.asset_list(b):
            what = x.get("component") or x.get("path") or x.get("describes", "")
            print(f"{x['status']:8}  {x['id']:28} {x['kind']:10} {what}   ({', '.join(x['scenes'])})")
        return 0
    for w in r.warnings:
        print(f"warn  {w}")
    for e in r.errors:
        print(f"FAIL  {e}")
    path = scripts.latest(ep.dir / "script" / a.format)
    if b is not None and path is not None and r.ok:
        wpm = cfg.load(root, "voice")["words_per_minute"]
        secs = boards.scene_seconds(b, path, wpm)
        for sid, t in secs.items():
            print(f"      {sid:32} ~{t:5.1f} s")
        print(f"      {'total':32} ~{sum(secs.values()) / 60:5.1f} min")
    print(f"{len(r.errors)} error(s), {len(r.warnings)} warning(s)")
    return 0 if r.ok else 1


def cmd_voice(a, root):
    ep = find_episode(root, a.episode)
    ep.check_format("voice", a.format)
    if a.action in ("plan", "import") and not ep.approval_valid(f"script:{a.format}"):
        raise StateError(f"the {a.format} script isn't approved (or changed since): no narration before gate G2")
    try:
        if a.action == "import":
            e = voices.import_take(ep, a.format, a.section, file=a.file, url=a.url, flow_id=a.flow,
                                   credits=a.credits, note=a.note or "")
            print(f"imported {e['file']}: {e['seconds']:.1f} s, {e['chars']} characters")
            return 0
        if a.action == "align":
            t = voices.align_takes(ep, a.format)
            for s in t["scenes"]:
                print(f"  {s['id']:28} {s['start']:7.2f} - {s['end']:7.2f} s")
            print(f"{len(t['paragraphs'])} paragraphs, {t['duration']:.1f} s -> episodes/{ep.id}/audio/{a.format}/timing.json")
            return 0
        secs, use, problems = voices.chosen(ep, a.format)
    except voices.VoiceError as e:
        raise StateError(str(e)) from None
    total = sum(len(s.text) for s in secs)
    todo = sum(len(s.text) for s in secs if s.id not in use)
    for s in secs:
        t = use.get(s.id)
        state = f"take {t['take']}, {t['seconds']:.1f} s" if t else "TO GENERATE"
        print(f"  {s.id}  p{s.first}-p{s.last}  {s.words:4} words  {len(s.text):5} chars  {state:18} {', '.join(s.scenes)}")
    print(f"\n{len(secs)} section(s), {total} characters; {todo} still to generate")
    if a.action == "check":
        for p in problems:
            print(f"FAIL  {p}")
        return 1 if problems else 0
    print(f"texts: episodes/{ep.id}/audio/{a.format}/sections.json")
    return 0


def cmd_subtitles(a, root):
    from . import subtitles
    ep = find_episode(root, a.episode)
    if a.format not in ep.formats:
        raise StateError(f"{ep.id} isn't being made for {a.format} (formats: {', '.join(ep.formats)})")
    try:
        r = subtitles.write(ep, a.format, root)
    except subtitles.SubtitleError as e:
        raise StateError(str(e)) from None
    for p in r["too_wide"]:
        print(f"FAIL  {p}")
    print(f"{len(r['cues'])} cues, longest line {r['longest_line']} characters -> "
          + ", ".join(f"episodes/{ep.id}/subtitles/{f}" for f in r["files"]))
    return 1 if r["too_wide"] else 0


def cmd_doctor(a, root):
    results = doctor.run(root)
    for level, name, detail in results:
        print(f"{level:4}  {name:22} {detail}")
    fails = sum(1 for r in results if r[0] == doctor.FAIL)
    warns = sum(1 for r in results if r[0] == doctor.WARN)
    print(f"\n{fails} failing, {warns} warning(s)")
    return 1 if fails else 0


def parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="sw", description="Social Worker production line")
    p.add_argument("--root", type=Path, help=argparse.SUPPRESS)
    sub = p.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("new", help="create an episode")
    s.add_argument("title")
    s.add_argument("--category", required=True)
    s.add_argument("--formats", help="comma-separated: " + ",".join(FORMATS))
    s.add_argument("--slug")
    s.add_argument("--source", choices=["creator", "discovered"], default="creator")
    s.set_defaults(fn=cmd_new)

    s = sub.add_parser("status", help="where every episode is")
    s.add_argument("episode", nargs="?")
    s.set_defaults(fn=cmd_status)

    s = sub.add_parser("record", help="check and record a stage written by hand")
    s.add_argument("episode")
    s.add_argument("stage")
    s.add_argument("--format", type=_fmt, metavar="{youtube,reel,short,reel-<name>}")
    s.set_defaults(fn=cmd_record)

    s = sub.add_parser("approve", help="record the creator's approval (only after they gave it)")
    s.add_argument("episode")
    s.add_argument("gate", help="topic | script:<format> | storyboard:<format> | final:<format>")
    s.add_argument("--note", required=True, help="where and how the creator approved")
    s.add_argument("--by", default="creator")
    s.set_defaults(fn=cmd_approve)

    s = sub.add_parser("revoke", help="withdraw an approval")
    s.add_argument("episode")
    s.add_argument("gate")
    s.add_argument("--reason", required=True)
    s.set_defaults(fn=cmd_revoke)

    s = sub.add_parser("unlock", help="remove a lock left by a crashed run")
    s.add_argument("episode")
    s.set_defaults(fn=cmd_unlock)

    s = sub.add_parser("research", help="set up or check an episode's research")
    s.add_argument("action", choices=["init", "check"])
    s.add_argument("episode")
    s.set_defaults(fn=cmd_research)

    s = sub.add_parser("script", help="create, check or print an episode's script")
    s.add_argument("action", choices=["new", "check", "text"])
    s.add_argument("episode")
    s.add_argument("--format", required=True, type=_fmt, metavar="{youtube,reel,short,reel-<name>}")
    s.add_argument("--numbered", action="store_true", help="number the paragraphs, as storyboards refer to them")
    s.set_defaults(fn=cmd_script)

    s = sub.add_parser("storyboard", help="check a storyboard or list its assets")
    s.add_argument("action", choices=["check", "assets"])
    s.add_argument("episode")
    s.add_argument("--format", required=True, type=_fmt, metavar="{youtube,reel,short,reel-<name>}")
    s.set_defaults(fn=cmd_storyboard)

    s = sub.add_parser("voice", help="plan, import and check narration takes")
    s.add_argument("action", choices=["plan", "import", "check", "align"])
    s.add_argument("episode")
    s.add_argument("--format", required=True, type=_fmt, metavar="{youtube,reel,short,reel-<name>}")
    s.add_argument("--section")
    s.add_argument("--file", type=Path)
    s.add_argument("--url")
    s.add_argument("--flow", help="the ElevenLabs flow id the take came from")
    s.add_argument("--credits", type=float, help="credits the generation cost, if known")
    s.add_argument("--note")
    s.set_defaults(fn=cmd_voice)

    s = sub.add_parser("subtitles", help="write subtitle files from the approved narration and its timing")
    s.add_argument("episode")
    s.add_argument("--format", required=True, type=_fmt, metavar="{youtube,reel,short,reel-<name>}")
    s.set_defaults(fn=cmd_subtitles)

    s = sub.add_parser("doctor", help="check tools, configs, vendored files and readiness")
    s.set_defaults(fn=cmd_doctor)
    return p


def main(argv=None) -> int:
    for stream in (sys.stdout, sys.stderr):                 # Windows consoles default to cp1252
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    a = parser().parse_args(argv)
    root = (a.root or cfg.default_root()).resolve()
    try:
        return a.fn(a, root) or 0
    except (StateError, StageFailed, cfg.ConfigError, ValueError) as e:
        print(f"error: {e}", file=sys.stderr)
        return 1
