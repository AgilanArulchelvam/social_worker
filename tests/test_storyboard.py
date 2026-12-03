"""WP4: storyboard checks. A scene without a visual, an uncovered paragraph and a missing asset are
each caught, along with the other rules in docs/VISUAL_STANDARD.md."""
import copy
import json

import pytest

from sw import storyboard, validators
from sw.cli import main
from sw.state import StageFailed
from tests.conftest import REPO, write
from tests.test_script import HEAD, episode_at_script

NARRATION = ("The Lok Sabha passed it on 1 December. [C1]\n\n"
             "PRS estimates 824 seats {#seats}. [C2]\n\n"
             "Both answers sound fair.\n")


def scene(sid, a, z, **kw):
    s = {"id": sid, "title": "A scene", "paragraphs": {"from": a, "to": z},
         "purpose": "Show what changed and when.", "setting": "Parliament",
         "visual": "The chamber fills; a vote board lights up.", "layout": "Chamber centre, board right.",
         "camera": "slow push-in", "beats": [{"at": "start", "action": "Chamber fades in."}],
         "on_screen_text": [], "source_cards": [], "characters": [],
         "assets": [{"id": "building", "kind": "component", "status": "exists", "component": "civicBuilding"}],
         "transition_in": "cut", "hold_after": 0.5, "illustration": False}
    s.update(kw)
    return s


def board(scenes, version="v1"):
    return {"episode": "001-how-a-bill-becomes-law", "format": "youtube", "script_version": version,
            "scenes": scenes}


GOOD = [scene("s01_vote", 1, 1, on_screen_text=[{"text": "1 December", "claims": ["C1"], "role": "date"}],
              source_cards=[{"text": "Source: LiveLaw, 1 Dec 2026", "claims": ["C1"]}]),
        scene("s02_seats", 2, 3, beats=[{"at": "cue:seats", "action": "Counter runs to 824."},
                                        {"at": "p3", "action": "Scale balances."}])]


@pytest.fixture
def ep(root):
    e = episode_at_script(root)
    write(e.dir / "script" / "youtube" / "v1.md", HEAD + NARRATION)
    e.run("script", "youtube", validators.RECORDABLE["script"])
    return e


def errors(ep, b):
    write(ep.dir / "storyboard" / "youtube.json", json.dumps(b))
    # the components live in the real repository; point the check there
    return storyboard.check(ep.dir / "storyboard" / "youtube.json", episode_dir=ep.dir, root=REPO,
                            fmt="youtube")[0].errors


def test_good_storyboard_passes(ep):
    assert errors(ep, board(GOOD)) == []


def test_scene_without_a_visual_fails(ep):
    b = board(copy.deepcopy(GOOD))
    del b["scenes"][0]["visual"]
    assert any("'visual' is a required property" in e for e in errors(ep, b))
    b["scenes"][0]["visual"] = ""
    assert any("visual" in e for e in errors(ep, b))


def test_uncovered_paragraph_fails(ep):
    b = board([GOOD[0], scene("s02_seats", 3, 3)])
    assert any("paragraphs 2–2 are not covered" in e for e in errors(ep, b))
    b = board([GOOD[0]])
    assert any("paragraphs 2–3 are not covered" in e for e in errors(ep, b))
    b = board([GOOD[0], scene("s02_seats", 1, 3)])
    assert any("already covered" in e for e in errors(ep, b))


def test_missing_asset_fails(ep):
    s = scene("s02_seats", 2, 3, assets=[{"id": "chamber", "kind": "component", "status": "exists",
                                          "component": "hemicycleChamber"},
                                         {"id": "logo", "kind": "svg", "status": "exists", "path": "no/such.svg"}])
    errs = errors(ep, board([GOOD[0], s]))
    assert any("component 'hemicycleChamber' doesn't exist" in e for e in errs)
    assert any("file 'no/such.svg' doesn't exist" in e for e in errs)
    s["assets"] = [{"id": "chamber", "kind": "component", "status": "to_build", "component": "hemicycleChamber"}]
    assert errors(ep, board([GOOD[0], s])) == []


def test_figure_on_screen_needs_claim_and_source_card(ep):
    s = scene("s01_vote", 1, 1, on_screen_text=[{"text": "363–166", "claims": []}])
    errs = errors(ep, board([s, GOOD[1]]))
    assert any("cites no claim" in e for e in errs) and any("no source card" in e for e in errs)


def test_beats_must_point_inside_the_scene(ep):
    s = scene("s01_vote", 1, 1, beats=[{"at": "cue:seats", "action": "Counter runs."}, {"at": "p3", "action": "Too late."}])
    errs = errors(ep, board([s, GOOD[1]]))
    assert any("no {#seats}" in e for e in errs) and any("p3 is outside" in e for e in errs)


def test_real_place_needs_references_or_a_reason(ep):
    s = copy.deepcopy(GOOD[1])
    s["assets"] = [{"id": "parliament", "kind": "svg", "status": "to_build", "real_place": True}]
    assert any("shows a real place" in e for e in errors(ep, board([GOOD[0], s])))
    s["assets"][0]["references"] = ["S1"]                       # S1 is a research source, not a visual one
    assert any("must be visual_reference" in e for e in errors(ep, board([GOOD[0], s])))
    s["assets"][0] = {"id": "parliament", "kind": "svg", "status": "to_build", "real_place": True,
                      "generic_reason": "No reference photos recorded; drawn as a generic civic building."}
    assert errors(ep, board([GOOD[0], s])) == []


def test_stale_script_version_fails(ep):
    assert any("latest is v1" in e for e in errors(ep, board(GOOD, version="v2")))


def test_record_runs_the_check(ep):
    ep.approve("script:youtube", by="creator", note="test")
    b = board([GOOD[0]])
    write(ep.dir / "storyboard" / "youtube.json", json.dumps(b))
    with pytest.raises(StageFailed, match="not covered"):
        ep.run("storyboard", "youtube", validators.RECORDABLE["storyboard"])


def test_asset_list_merges_and_puts_to_build_first():
    b = board([scene("s01_a", 1, 1, assets=[{"id": "map", "kind": "component", "status": "exists", "component": "genericMap"}]),
               scene("s02_b", 2, 2, assets=[{"id": "map", "kind": "component", "status": "exists", "component": "genericMap"},
                                            {"id": "board", "kind": "component", "status": "to_build"}])])
    lst = storyboard.asset_list(b)
    assert [a["id"] for a in lst] == ["board", "map"] and lst[1]["scenes"] == ["s01_a", "s02_b"]


def test_cli_check_and_assets(ep, capsys, monkeypatch):
    monkeypatch.setattr(storyboard, "components", lambda root: {"civicBuilding"})
    write(ep.dir / "storyboard" / "youtube.json", json.dumps(board(GOOD)))
    a = ["--root", str(ep.root), "storyboard"]
    assert main(a + ["check", ep.id, "--format", "youtube"]) == 0
    out = capsys.readouterr().out
    assert "s02_seats" in out and "0 error(s)" in out
    assert main(a + ["assets", ep.id, "--format", "youtube"]) == 0
    assert "civicBuilding" in capsys.readouterr().out


def test_hypothetical_numbers_need_no_claim_but_are_marked(ep):
    s = scene("s01_vote", 1, 1, on_screen_text=[{"text": "200 students", "claims": [], "hypothetical": True}])
    assert errors(ep, board([s, GOOD[1]])) == []
    s["on_screen_text"][0]["hypothetical"] = False
    assert any("cites no claim" in e for e in errors(ep, board([s, GOOD[1]])))


def test_components_include_those_defined_through_the_alias():
    from tests.conftest import REPO
    found = storyboard.components(REPO)
    assert {"indiaMap", "civicBuilding", "counter", "checklist", "freezeLock", "endCard"} <= found
