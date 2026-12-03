"""`sw doctor`: is this machine and this repo ready to produce? Reports, changes nothing."""
from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

from . import config as cfg
from .jsonio import read_json, sha256_file

OK, WARN, FAIL = "OK", "WARN", "FAIL"


def _run(cmd: list[str], cwd: Path, timeout: int = 60) -> tuple[int, str]:
    exe = shutil.which(cmd[0])
    if not exe:
        return 127, f"{cmd[0]} not found on PATH"
    try:
        r = subprocess.run([exe, *cmd[1:]], cwd=cwd, capture_output=True, text=True, timeout=timeout,
                           encoding="utf-8", errors="replace")
    except subprocess.TimeoutExpired:
        return 124, f"timed out after {timeout} s"
    return r.returncode, (r.stdout + r.stderr).strip()


def check_python(root: Path):
    v = sys.version_info
    yield (OK if v >= (3, 11) else FAIL, "python", f"{v.major}.{v.minor}.{v.micro} ({sys.executable})")


def check_configs(root: Path):
    for name in cfg.CONFIGS:
        try:
            cfg.load(root, name)
            yield OK, f"config/{name}.json", "valid"
        except cfg.ConfigError as e:
            yield FAIL, f"config/{name}.json", str(e)


def check_tools(root: Path):
    production = cfg.load(root, "production")
    want = production["renderer"]
    code, out = _run(["node", "--version"], root)
    if code:
        yield FAIL, "node", out
    else:
        major = int(re.match(r"v(\d+)", out).group(1))
        yield (OK if major >= want["node_min_major"] else FAIL), "node", f"{out} (need >= {want['node_min_major']})"
    for tool in ("ffmpeg", "ffprobe"):
        code, out = _run([tool, "-version"], root)
        yield (FAIL if code else OK), tool, out.splitlines()[0] if out else "no output"
    if not (root / "node_modules").exists():
        yield FAIL, "node_modules", "missing: run `npm ci`"
        return
    code, out = _run(["npx", "--no-install", "hyperframes", "--version"], root, timeout=120)
    got = out.strip().splitlines()[-1] if out.strip() else ""
    yield (OK if code == 0 and got == want["hyperframes"] else FAIL), "hyperframes", \
        f"{got or out} (pinned {want['hyperframes']})"
    code, out = _run(["node", "-e", "console.log(require('gsap/package.json').version)"], root)
    yield (OK if out == want["gsap"] else FAIL), "gsap package", f"{out} (pinned {want['gsap']})"
    code, out = _run(["node", "-e", "const p=require('playwright');const e=p.chromium.executablePath();"
                      "console.log(require('fs').existsSync(e)?'chromium '+e:'MISSING '+e)"], root)
    if code:
        yield FAIL, "playwright", out
    elif out.startswith("MISSING"):
        yield FAIL, "playwright chromium", "not installed: run `npx playwright install chromium`"
    else:
        yield OK, "playwright", out


def check_vendor(root: Path):
    mpath = root / "visuals" / "vendor" / "manifest.json"
    if not mpath.exists():
        yield FAIL, "visuals/vendor", "no manifest.json: run `npm run vendor`"
        return
    bad = []
    files = read_json(mpath)["files"]
    for f in files:
        p = root / "visuals" / "vendor" / f["path"]
        if not p.exists():
            bad.append(f"missing {f['path']}")
        elif sha256_file(p) != f["sha256"]:
            bad.append(f"changed {f['path']}")
    yield (FAIL if bad else OK), "visuals/vendor", "; ".join(bad) if bad else f"{len(files)} files match manifest"


OTHER_CHANNEL = "thecoding" + "_mechanic"      # split so this file doesn't match itself


def check_isolation(root: Path):
    """No code or config of this channel may point at The Coding Mechanic."""
    hits = []
    for folder in ("sw", "config", "scripts", "visuals"):
        for p in (root / folder).rglob("*"):
            if p.is_file() and "vendor" not in p.parts and p.suffix in (".py", ".json", ".js", ".mjs", ".html", ".css", ".sh", ".ps1"):
                if OTHER_CHANNEL in p.read_text(encoding="utf-8", errors="ignore"):
                    hits.append(p.relative_to(root).as_posix())
    yield (FAIL if hits else OK), "isolation", (f"refers to {OTHER_CHANNEL}: " + ", ".join(hits)) if hits \
        else "no references to The Coding Mechanic"


def check_readiness(root: Path):
    voice = cfg.load(root, "voice")
    if voice["route"] == "mcp":
        yield OK, "elevenlabs route", "MCP connector: Claude generates each take and `sw voice import` records it (D2)"
    elif os.environ.get(voice["api_key_env"]):
        yield OK, "elevenlabs key", f"${voice['api_key_env']} is set"
    else:
        yield WARN, "elevenlabs key", f"${voice['api_key_env']} not set (route is api)"
    yield (OK if voice["voice_id"] else WARN), "voice", voice["voice_id"] or "not chosen yet (decision D1)"
    backup = cfg.load(root, "production")["media_backup_dir"]
    if not backup:
        yield WARN, "media backup", "media_backup_dir not set (decision D4b)"
    else:
        yield (OK if Path(backup).is_dir() else FAIL), "media backup", backup
    account = cfg.load(root, "account")
    if not account["instagram"]["user_id"] or not account["youtube"]["channel_id"]:
        yield WARN, "accounts", "Instagram / YouTube IDs not set (needed from WP9)"
    code, out = _run(["git", "status", "--porcelain"], root)
    if code:
        yield WARN, "git", "not a git repository"
    else:
        n = len([l for l in out.splitlines() if l.strip()])
        yield OK, "git", "clean" if n == 0 else f"{n} uncommitted change(s)"


CHECKS = (check_python, check_configs, check_tools, check_vendor, check_isolation, check_readiness)


def run(root: Path) -> list[tuple[str, str, str]]:
    results = []
    for check in CHECKS:
        try:
            results.extend(check(root))
        except Exception as e:                      # a broken check is itself a failure, never a crash
            results.append((FAIL, check.__name__, f"{type(e).__name__}: {e}"))
    return results
