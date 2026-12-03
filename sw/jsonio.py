"""Small file helpers: atomic JSON writes and content hashes."""
from __future__ import annotations

import datetime as _dt
import hashlib
import json
import os
import tempfile
from pathlib import Path

IGNORED_NAMES = {".gitkeep", ".DS_Store", "Thumbs.db"}


def now() -> str:
    return _dt.datetime.now(_dt.timezone.utc).isoformat(timespec="seconds")


def read_json(path: Path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def write_json_atomic(path: Path, data) -> None:
    """Write JSON so that a crash at any point leaves either the old file or the new one, never a
    half-written file: serialise first, write a temporary file in the same folder, flush it to
    disk, then rename it over the target."""
    text = json.dumps(data, indent=2, ensure_ascii=False) + "\n"      # fails before touching disk
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=f".{path.name}.", suffix=".tmp", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(text)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp, path)
    except BaseException:
        try:
            os.remove(tmp)
        except FileNotFoundError:
            pass
        raise


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def files_under(path: Path) -> list[Path]:
    """Files that count as content: everything under a folder except placeholders."""
    if path.is_file():
        return [path]
    if not path.is_dir():
        return []
    return sorted(p for p in path.rglob("*") if p.is_file() and p.name not in IGNORED_NAMES)


def hash_path(path: Path) -> str | None:
    """Content hash of a file, or of a folder (names + contents of every file in it).
    None if the path is missing or is an empty folder: an empty folder isn't an output."""
    path = Path(path)
    if path.is_file():
        return sha256_file(path)
    files = files_under(path)
    if not files:
        return None
    h = hashlib.sha256()
    for f in files:
        h.update(f.relative_to(path).as_posix().encode())
        h.update(b"\0")
        h.update(sha256_file(f).encode())
        h.update(b"\n")
    return h.hexdigest()


def hash_obj(obj) -> str:
    return hashlib.sha256(json.dumps(obj, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
