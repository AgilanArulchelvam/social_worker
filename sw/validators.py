"""Checks run when Claude records a stage it wrote by hand (`sw record`). WP1 has the generic ones,
WP2 the research check, WP3 the script check, WP4 the storyboard check."""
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


def script_check(ctx: Context) -> None:
    from . import script
    r, _ = script.check_episode(ctx.episode, ctx.fmt)
    if not r.ok:
        raise StageFailed("script check failed:\n  " + "\n  ".join(r.errors))


def storyboard_check(ctx: Context) -> None:
    from . import storyboard
    r, _ = storyboard.check_episode(ctx.episode, ctx.fmt)
    if not r.ok:
        raise StageFailed("storyboard check failed:\n  " + "\n  ".join(r.errors))


def voice_check(ctx: Context) -> None:
    from . import voice
    _, _, problems = voice.chosen(ctx.episode, ctx.fmt)
    if problems:
        raise StageFailed("voice takes incomplete:\n  " + "\n  ".join(problems))


def outputs_only(ctx: Context) -> None:
    """No content check yet: the stage runner itself fails if the outputs are missing or empty."""


RECORDABLE = {
    "topic": topic,
    "research": research_check,
    "script": script_check,
    "storyboard": storyboard_check,
    "scenes": outputs_only,
    "voice": voice_check,
}
