"""Checks run when Claude records a stage it wrote by hand (`sw record`). WP1 has the generic ones,
WP2 the research check; script and storyboard checks arrive in WP3 and WP4 and register here."""
from __future__ import annotations

import re

from .state import Context, StageFailed

FILL = re.compile(r"^\s*FILL\b", re.M)


def topic(ctx: Context) -> None:
    text = ctx.path("topic.md").read_text(encoding="utf-8")
    left = len(FILL.findall(text))
    if left:
        raise StageFailed(f"topic.md still has {left} unfilled FILL section(s)")


def research_check(ctx: Context) -> None:
    from . import research
    r = research.check(ctx.path("research"))
    if not r.ok:
        raise StageFailed("research check failed:\n  " + "\n  ".join(r.errors))


def outputs_only(ctx: Context) -> None:
    """No content check yet: the stage runner itself fails if the outputs are missing or empty."""


RECORDABLE = {
    "topic": topic,
    "research": research_check,
    "script": outputs_only,
    "storyboard": outputs_only,
    "scenes": outputs_only,
}
