"""Creating episode folders."""
from __future__ import annotations

import re
import unicodedata
from pathlib import Path

from . import config as cfg
from .jsonio import now, write_json_atomic
from .state import Episode, StateError, base_format, is_format

TOPIC_TEMPLATE = """# {title}

<!-- Claude fills every section, then runs `sw record {id} topic`. The creator approves with
     `sw approve {id} topic` (run only after the creator has said so). Remove these FILL markers. -->

## The topic
FILL: one paragraph: what this episode is about.

## Why it matters
FILL

## Why it's interesting
FILL

## Storytelling angle
FILL

## Visual opportunities
FILL: buildings, places, maps, timelines, data this story can show.

## Sources available
FILL: what kinds of primary and reputable sources exist (detail goes in research/).

## Current relevance
FILL: why now, or "evergreen".

## Formats
{formats}
"""


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return re.sub(r"-{2,}", "-", slug)[:48].strip("-")


def next_number(root: Path) -> int:
    base = Path(root) / "episodes"
    nums = [int(d.name[:3]) for d in base.glob("[0-9][0-9][0-9]-*") if d.is_dir()] if base.exists() else []
    return max(nums, default=0) + 1


def create(root: Path, title: str, *, category: str, formats: list[str] | None = None,
           slug: str | None = None, source: str = "creator") -> Episode:
    root = Path(root)
    production = cfg.load(root, "production")
    platforms = cfg.load(root, "platforms")
    if category not in production["categories"]:
        raise StateError(f"unknown category {category!r}: one of {', '.join(production['categories'])}")
    formats = list(formats or production["default_formats"])
    unknown = [f for f in formats if not is_format(f) or base_format(f) not in platforms["formats"]]
    if unknown:
        raise StateError(f"no platform settings for {', '.join(unknown)} in config/platforms.json")
    slug = slugify(slug or title)
    if not slug:
        raise StateError("the title gives an empty slug: pass --slug")
    if any(d.name.partition("-")[2] == slug for d in (root / "episodes").glob("[0-9][0-9][0-9]-*")):
        raise StateError(f"an episode with slug {slug!r} already exists")
    ep_id = f"{next_number(root):03d}-{slug}"
    info = {"id": ep_id, "slug": slug, "title": title.strip(), "category": category,
            "formats": formats, "source": source, "created": now()}
    cfg.validate("episode", info)
    d = root / "episodes" / ep_id
    d.mkdir(parents=True, exist_ok=False)
    write_json_atomic(d / "episode.json", info)
    (d / "topic.md").write_text(TOPIC_TEMPLATE.format(title=info["title"], id=ep_id,
                                                      formats=", ".join(formats)), encoding="utf-8")
    ep = Episode(d, root)
    ep.log("created", "-", title=info["title"], formats=formats)
    ep.save()
    return ep
