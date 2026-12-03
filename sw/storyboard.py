"""Storyboards (`sw storyboard check|assets`): one JSON file per format, checked against the script.

The rules are in docs/VISUAL_STANDARD.md. In short:
  * the file follows sw/schemas/storyboard.schema.json, so every scene has a visual, a layout, a
    camera, beats, on-screen text, source cards, characters, assets and a transition;
  * it is made from the latest script version, and its scenes cover every narration paragraph
    exactly once, in order;
  * beats point to a paragraph or a cue the scene actually covers;
  * on-screen figures, dates and quotations cite claims, and a scene that shows one has a source card;
  * an asset marked "exists" really exists; a real place or building has visual references, or
    says why it is drawn as a generic illustration; real people are never drawn with a likeness.
Errors block `sw record <id> storyboard --format <f>`. `sw storyboard assets` lists what WP5 and the
scene work must build.
"""
from __future__ import annotations

import re
from pathlib import Path

from . import config as cfg
from . import script as scripts
from .jsonio import read_json
from .research import Report

# SW.components.<name> = function, or C.<name> = function where C aliases SW.components
COMPONENT_DEF = re.compile(r"^\s*(?:SW\.components|C)\.([A-Za-z_][A-Za-z0-9_]*)\s*=\s*function", re.M)


def components(root: Path) -> set[str]:
    """Component names defined in visuals/components/*.js."""
    found = set()
    for f in (Path(root) / "visuals" / "components").glob("*.js"):
        found.update(COMPONENT_DEF.findall(f.read_text(encoding="utf-8")))
    return found


def _figure(text: str) -> bool:
    return any(rx.search(text) for _, rx in scripts.FACT_MARKERS)


def check(board_path: Path, *, episode_dir: Path, root: Path, fmt: str) -> tuple[Report, dict | None]:
    r = Report()
    p = Path(board_path)
    if not p.exists():
        r.errors.append(f"missing storyboard/{fmt}.json")
        return r, None
    try:
        b = read_json(p)
        cfg.validate("storyboard", b)
    except ValueError as e:
        r.errors.append(f"storyboard/{fmt}.json is not valid JSON: {e}")
        return r, None
    except cfg.ConfigError as e:
        r.errors.append(str(e))
        return r, None
    ep_dir = Path(episode_dir)
    if b["format"] != fmt:
        r.errors.append(f"format is {b['format']}, but this is the {fmt} storyboard")

    latest = scripts.latest(ep_dir / "script" / fmt)
    if latest is None:
        r.errors.append(f"no {fmt} script to storyboard")
        return r, b
    if b["script_version"] != latest.stem:
        r.errors.append(f"made from script {b['script_version']}, but the latest is {latest.stem}: update it")
    s = scripts.parse(latest)
    n = len(s.paragraphs)
    claims = {}
    try:
        claims = {c["id"]: c for c in read_json(ep_dir / "research" / "claims.json")["claims"]}
    except (OSError, ValueError, KeyError) as e:
        r.errors.append(f"can't read the research claims: {e}")
    sources = {}
    try:
        sources = {x["id"]: x for x in read_json(ep_dir / "research" / "sources.json")["sources"]}
    except (OSError, ValueError, KeyError):
        pass
    have = components(root)

    ids, expected = set(), 1
    for sc in b["scenes"]:
        sid = sc["id"]
        if sid in ids:
            r.errors.append(f"{sid}: duplicate scene id")
        ids.add(sid)
        a, z = sc["paragraphs"]["from"], sc["paragraphs"]["to"]
        if z < a:
            r.errors.append(f"{sid}: paragraphs run backwards ({a} to {z})")
            continue
        if a > expected:
            r.errors.append(f"paragraphs {expected}–{a - 1} are not covered by any scene (before {sid})")
        elif a < expected:
            r.errors.append(f"{sid}: paragraphs {a}–{min(z, expected - 1)} are already covered by an earlier scene")
        expected = max(expected, z + 1)
        if z > n:
            r.errors.append(f"{sid}: covers paragraph {z}, but the script has {n}")
        covered = s.paragraphs[a - 1:min(z, n)]
        cues = {c for para in covered for c in para.cues}

        for beat in sc["beats"]:
            at = beat["at"]
            if at.startswith("p") and not (a <= int(at[1:]) <= z):
                r.errors.append(f"{sid}: beat at {at} is outside the scene's paragraphs {a}–{z}")
            if at.startswith("cue:") and at[4:] not in cues:
                r.errors.append(f"{sid}: beat at {at}: no {{#{at[4:]}}} in the scene's narration")

        shows_figure = False
        for t in sc["on_screen_text"]:
            unknown = [c for c in t["claims"] if claims and c not in claims]
            if unknown:
                r.errors.append(f"{sid}: on-screen text cites unknown claim(s) {', '.join(unknown)}")
            if _figure(t["text"]) and t.get("role") != "cta" and not t.get("hypothetical"):
                shows_figure = True
                if not t["claims"]:
                    r.errors.append(f"{sid}: on-screen \"{t['text']}\" shows a figure, date or quotation "
                                    "but cites no claim")
            for cid in t["claims"]:
                c = claims.get(cid)
                if c and c["type"] == "quotation" and t.get("role") == "quote" and \
                        scripts.normalise(c["quote"]) not in scripts.normalise(t["text"]):
                    r.errors.append(f"{sid}: quote on screen must use the exact words of {cid}")
        for card in sc["source_cards"]:
            unknown = [c for c in card["claims"] if claims and c not in claims]
            if unknown:
                r.errors.append(f"{sid}: source card cites unknown claim(s) {', '.join(unknown)}")
        if shows_figure and not sc["source_cards"]:
            r.errors.append(f"{sid}: shows a figure, date or quotation on screen but has no source card")

        for ch in sc["characters"]:
            if ch.get("real_person") and ch["depiction"] not in ("silhouette", "name_card", "neutral_figure"):
                r.errors.append(f"{sid}: {ch['who']} is a real person: silhouette, name card or neutral figure only")

        for asset in sc["assets"]:
            aid = asset["id"]
            if asset["status"] == "exists":
                if asset["kind"] == "component":
                    if asset.get("component") not in have:
                        r.errors.append(f"{sid}: asset {aid}: component {asset.get('component')!r} doesn't exist "
                                        "in visuals/components (mark it to_build)")
                elif not asset.get("path") or not (Path(root) / asset["path"]).exists():
                    r.errors.append(f"{sid}: asset {aid}: file {asset.get('path')!r} doesn't exist (mark it to_build)")
            if asset.get("real_place"):
                refs = asset.get("references") or []
                bad = [x for x in refs if sources and sources.get(x, {}).get("kind") != "visual_reference"]
                if bad:
                    r.errors.append(f"{sid}: asset {aid}: {', '.join(bad)} must be visual_reference sources")
                if not refs and not asset.get("generic_reason"):
                    r.errors.append(f"{sid}: asset {aid} shows a real place: give visual references, or a "
                                    "generic_reason and draw it as an openly generic illustration")
            if asset["kind"] in ("sfx", "music", "image") and asset["status"] == "exists" and not asset.get("licence"):
                r.errors.append(f"{sid}: asset {aid} needs its licence recorded")
        if not sc["assets"]:
            r.warnings.append(f"{sid}: lists no assets")
    if expected <= n:
        r.errors.append(f"paragraphs {expected}–{n} are not covered by any scene")
    return r, b


def check_episode(ep, fmt: str) -> tuple[Report, dict | None]:
    return check(ep.dir / "storyboard" / f"{fmt}.json", episode_dir=ep.dir, root=ep.root, fmt=fmt)


def asset_list(board: dict) -> list[dict]:
    """Every asset, once, with the scenes that use it; to_build first."""
    out: dict[str, dict] = {}
    for sc in board["scenes"]:
        for a in sc["assets"]:
            e = out.setdefault(a["id"], {**a, "scenes": []})
            e["scenes"].append(sc["id"])
            if a["status"] == "to_build":
                e["status"] = "to_build"
    return sorted(out.values(), key=lambda a: (a["status"] != "to_build", a["id"]))


def scene_seconds(board: dict, script_path: Path, wpm: float) -> dict[str, float]:
    """Estimated narration seconds per scene, plus its hold."""
    s = scripts.parse(script_path)
    out = {}
    for sc in board["scenes"]:
        a, z = sc["paragraphs"]["from"], sc["paragraphs"]["to"]
        words = sum(len(p.text.split()) for p in s.paragraphs[a - 1:z])
        out[sc["id"]] = words / wpm * 60 + sc["hold_after"]
    return out
