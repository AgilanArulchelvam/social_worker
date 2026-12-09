import json
import os
import time

import pytest

from sw import episodes, validators
from sw.state import Episode, StageFailed, StateError, find_episode
from tests.conftest import FILLED_TOPIC, write


def new(root, formats=("youtube", "reel")):
    return episodes.create(root, "How a Bill Becomes Law", category="parliament", formats=list(formats))


def writer(rel, text="x"):
    """A stage function that writes one output and counts its calls."""
    def fn(ctx):
        fn.calls += 1
        write(ctx.path(rel), text)
    fn.calls = 0
    return fn


def approved_topic(root):
    ep = new(root)
    write(ep.dir / "topic.md", FILLED_TOPIC)
    ep.run("topic", None, validators.topic)
    ep.approve("topic", by="creator", note="test")
    return ep


# ---------- creating episodes ----------
def test_create_episode(root):
    ep = new(root)
    assert ep.id == "001-how-a-bill-becomes-law"
    assert (ep.dir / "topic.md").exists() and (ep.dir / "state.json").exists()
    assert ep.phase("youtube") == "NEW"
    assert episodes.create(root, "Second", category="history").id.startswith("002-")
    assert find_episode(root, "1").id == ep.id and find_episode(root, "how-a-bill-becomes-law").id == ep.id


def test_create_refuses_bad_input(root):
    new(root)
    with pytest.raises(StateError, match="already exists"):
        new(root)
    with pytest.raises(StateError, match="unknown category"):
        episodes.create(root, "X topic", category="gossip")
    with pytest.raises(StateError, match="no platform settings"):
        episodes.create(root, "Y topic", category="history", formats=["tiktok"])


# ---------- gates ----------
def test_topic_template_must_be_filled(root):
    ep = new(root)
    with pytest.raises(StageFailed, match="FILL"):
        ep.run("topic", None, validators.topic)
    assert ep.phase("youtube") == "TOPIC_FAILED"
    write(ep.dir / "topic.md", FILLED_TOPIC)
    assert ep.run("topic", None, validators.topic) == "done"
    assert ep.phase("youtube") == "TOPIC_DISCOVERED"


def test_research_needs_topic_approval(root):
    ep = new(root)
    write(ep.dir / "topic.md", FILLED_TOPIC)
    ep.run("topic", None, validators.topic)
    with pytest.raises(StateError, match="needs approval first: topic"):
        ep.run("research", None, writer("research/research.md"))
    ep.approve("topic", by="creator", note="said yes in chat")
    assert ep.phase("reel") == "TOPIC_APPROVED"
    assert ep.run("research", None, writer("research/research.md")) == "done"
    assert ep.phase("reel") == "RESEARCH_READY"


def test_approval_needs_a_note_and_a_finished_stage(root):
    ep = new(root)
    with pytest.raises(StateError):
        ep.approve("topic", by="creator", note="ok")               # topic stage not done yet
    write(ep.dir / "topic.md", FILLED_TOPIC)
    ep.run("topic", None, validators.topic)
    with pytest.raises(StateError, match="note"):
        ep.approve("topic", by="creator", note="  ")


def test_approval_lapses_when_the_approved_file_changes(root):
    ep = approved_topic(root)
    assert ep.approval_valid("topic")
    write(ep.dir / "topic.md", FILLED_TOPIC + "\nA late edit.\n")
    assert not ep.approval_valid("topic")
    assert not ep.is_fresh("topic")
    with pytest.raises(StateError):
        ep.run("research", None, writer("research/research.md"))


def test_script_approval_covers_research_too(root):
    ep = approved_topic(root)
    ep.run("research", None, writer("research/research.md", "facts"))
    ep.run("script", "youtube", writer("script/youtube/v1.md", "narration"))
    ep.approve("script:youtube", by="creator", note="approved v1")
    assert ep.phase("youtube") == "SCRIPT_APPROVED"
    assert ep.phase("reel") == "RESEARCH_READY"                     # formats move independently
    write(ep.dir / "research" / "research.md", "facts, corrected")   # research changes after approval
    assert not ep.approval_valid("script:youtube")
    assert not ep.is_fresh("script:youtube")                        # its input changed
    with pytest.raises(StateError):
        ep.run("storyboard", "youtube", writer("storyboard/youtube.json", "{}"))


def test_new_script_version_cancels_approval(root):
    ep = approved_topic(root)
    ep.run("research", None, writer("research/research.md"))
    ep.run("script", "reel", writer("script/reel/v1.md", "v1"))
    ep.approve("script:reel", by="creator", note="ok")
    write(ep.dir / "script" / "reel" / "v2.md", "v2")
    assert not ep.approval_valid("script:reel")


# ---------- caching and resume ----------
def test_finished_stage_is_skipped_until_an_input_changes(root):
    ep = approved_topic(root)
    fn = writer("research/research.md")
    assert ep.run("research", None, fn) == "done"
    assert ep.run("research", None, fn) == "skipped"
    assert fn.calls == 1
    write(ep.dir / "topic.md", FILLED_TOPIC + "\nchanged\n")
    ep.run("topic", None, validators.topic)
    ep.approve("topic", by="creator", note="re-approved")
    assert ep.run("research", None, fn) == "done"
    assert fn.calls == 2
    assert ep.run("research", None, fn, force=True) == "done"
    assert fn.calls == 3


def test_changing_a_dependent_config_reruns_the_stage(root):
    ep = approved_topic(root)
    ep.run("research", None, writer("research/r.md"))
    ep.run("script", "youtube", writer("script/youtube/v1.md"))
    ep.approve("script:youtube", by="creator", note="ok")
    fn = writer("storyboard/youtube.json", "{}")
    ep.run("storyboard", "youtube", fn)
    assert ep.run("storyboard", "youtube", fn) == "skipped"
    p = root / "config" / "visual_style.json"
    data = json.loads(p.read_text(encoding="utf-8"))
    data["colours"]["ink"] = "#000000"
    p.write_text(json.dumps(data), encoding="utf-8")
    assert not ep.is_fresh("storyboard:youtube")
    assert ep.run("storyboard", "youtube", fn) == "done"


def test_tool_version_is_part_of_the_cache_key(root):
    ep = approved_topic(root)
    fn = writer("research/r.md")
    ep.run("research", None, fn, tools={"x": "1"})
    assert ep.run("research", None, fn, tools={"x": "1"}) == "skipped"
    assert ep.run("research", None, fn, tools={"x": "2"}) == "done"


def test_failed_stage_is_recorded_then_resumes(root):
    ep = approved_topic(root)

    def flaky(ctx):
        flaky.calls += 1
        if flaky.calls == 1:
            ctx.meta["cost"] = {"credits": 100}
            raise RuntimeError("provider timed out")
        ctx.meta["provider"] = "test"
        ctx.meta["cost"] = {"credits": 800}
        write(ctx.path("research/r.md"), "ok")
    flaky.calls = 0

    with pytest.raises(StageFailed, match="provider timed out"):
        ep.run("research", None, flaky)
    r = ep.record("research")
    assert r["status"] == "failed" and r["failures"] == 1 and "timed out" in r["error"]
    assert ep.phase("youtube") == "RESEARCH_FAILED"
    again = Episode(ep.dir, root)                                    # a fresh process reads the saved state
    assert again.run("research", None, flaky) == "done"
    r = again.record("research")
    assert r["attempts"] == 2 and r["failures"] == 1 and r["error"] is None and r["provider"] == "test"
    assert again.costs() == {"totals": {"credits": 900}, "unknown_entries": 0}   # failed runs cost too


def test_stage_without_output_fails(root):
    ep = approved_topic(root)
    with pytest.raises(StageFailed, match="no output"):
        ep.run("research", None, lambda ctx: None)


def test_interrupted_run_leaves_valid_state_and_reruns(root):
    ep = approved_topic(root)

    def interrupted(ctx):
        write(ctx.path("research/r.md"), "half")
        raise KeyboardInterrupt                                     # Ctrl+C or a killed process
    with pytest.raises(KeyboardInterrupt):
        ep.run("research", None, interrupted)
    assert not (ep.dir / ".lock").exists()                           # lock released
    saved = json.loads((ep.dir / "state.json").read_text(encoding="utf-8"))
    assert saved["stages"]["research"]["status"] == "running"
    again = Episode(ep.dir, root)
    assert again.phase("youtube") == "RESEARCH_IN_PROGRESS"
    assert again.run("research", None, writer("research/r.md", "whole")) == "done"


# ---------- locking ----------
def test_lock_blocks_a_second_run_and_stale_locks_are_cleared(root):
    ep = approved_topic(root)
    lock = ep.dir / ".lock"
    lock.write_text("pid 1 since earlier", encoding="utf-8")
    with pytest.raises(StateError, match="locked"):
        ep.run("research", None, writer("research/r.md"))
    old = time.time() - 13 * 3600                                    # lock_stale_hours is 12
    os.utime(lock, (old, old))
    assert ep.run("research", None, writer("research/r.md")) == "done"
    assert any(h["event"] == "stale-lock-removed" for h in ep.state["history"])
    lock.write_text("pid 1", encoding="utf-8")
    assert ep.unlock() and not lock.exists()


# ---------- the whole chain ----------
def test_full_chain_reaches_analytics(root):
    ep = new(root, formats=("reel",))
    f = "reel"
    write(ep.dir / "topic.md", FILLED_TOPIC)
    seen = []
    steps = [
        ("topic", None, validators.topic, "topic"),
        ("research", None, writer("research/r.md"), None),
        ("script", f, writer("script/reel/v1.md"), "script:reel"),
        ("storyboard", f, writer("storyboard/reel.json", "{}"), "storyboard:reel"),
        ("scenes", f, writer("scenes/reel/s01.html"), None),
        ("voice", f, writer("audio/reel/takes/s1.mp3"), None),
        ("timing", f, writer("audio/reel/timing.json", "{}"), None),
        ("render", f, writer("renders/reel/reel.mp4"), None),
        ("qa", f, writer("review/reel/qa/report.md"), None),
        ("package", f, writer("review/reel/package/caption.txt"), "final:reel"),
        ("publish", f, writer("publish/reel.json", "{}"), None),
        ("analytics", f, writer("analytics/reel/24h.json", "{}"), None),
    ]
    for stage, fmt, fn, gate in steps:
        assert ep.run(stage, fmt, fn) == "done"
        seen.append(ep.phase(f))
        if gate:
            ep.approve(gate, by="creator", note="test")
            seen.append(ep.phase(f))
    assert seen == ["TOPIC_DISCOVERED", "TOPIC_APPROVED", "RESEARCH_READY", "SCRIPT_DRAFTED",
                    "SCRIPT_APPROVED", "STORYBOARD_READY", "STORYBOARD_APPROVED", "VISUAL_ASSETS_READY",
                    "VOICE_GENERATED", "AUDIO_TIMED", "VIDEO_RENDERED", "QA_PASSED",
                    "AWAITING_CREATOR_APPROVAL", "APPROVED", "POSTED", "ANALYTICS_RECORDED"]


def test_publish_is_impossible_without_final_approval(root):
    ep = new(root, formats=("reel",))
    ep.state["stages"]["package:reel"] = {"status": "done"}          # even a forged record doesn't help
    with pytest.raises(StateError, match="final:reel"):
        ep.run("publish", "reel", writer("publish/reel.json"))


def test_format_rules(root):
    ep = new(root, formats=("reel",))
    with pytest.raises(StateError, match="isn't being made for youtube"):
        ep.run("script", "youtube", writer("script/youtube/v1.md"))
    with pytest.raises(ValueError, match="needs a format"):
        ep.run("script", None, writer("x"))
    with pytest.raises(ValueError, match="shared"):
        ep.run("research", "reel", writer("x"))


# ---------- several Reels per episode ----------
def test_reel_variants_follow_their_base_format(root):
    from sw.state import base_format, gate_subject, is_format, spec
    assert base_format("reel-r5") == "reel" and base_format("youtube") == "youtube"
    assert is_format("short-a1") and not is_format("youtube-x") and not is_format("reel-") and not is_format("tiktok")
    assert spec("script", "reel-r5").outputs == ("script/reel-r5",)
    assert gate_subject("script:reel-r5") == ("script:reel-r5", ("research", "script/reel-r5"))
    ep = episodes.create(root, "Variant topic", category="history", formats=["youtube", "reel", "reel-r5"])
    assert ep.phase("reel-r5") == "NEW"
    with pytest.raises(StateError, match="no platform settings"):
        episodes.create(root, "Bad variant", category="history", formats=["youtube-x"])
