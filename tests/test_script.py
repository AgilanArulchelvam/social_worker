"""WP3: script engine. Each rule in docs/SCRIPT_STANDARD.md is caught when broken, and an approved
version can't be changed without the approval lapsing."""
import pytest

from sw import episodes, script, validators
from sw.cli import main
from sw.state import StageFailed
from tests.conftest import FILLED_TOPIC, write
from tests.test_research import claim, setup, src

HEAD = "# Test (YouTube script, v1)\n\n---\n\n## Scene 1: Hook\n\n*Visual: a map.*\n\n**Voiceover**\n\n"


def research(d):
    """Research with every kind of claim the script rules care about."""
    return setup(d, [src("S1", excerpt='PRS: Ambedkar called "one man, one vote and one vote, one value" the principle.'),
                     src("S2", publisher="LiveLaw", kind="news")],
                 [claim("C1", ["S1", "S2"]),
                  claim("C2", ["S1"], type="statistic", single_source=True),
                  claim("C3", ["S1"], type="quotation", single_source=True,
                        quote="one man, one vote and one vote, one value"),
                  claim("C4", ["S1", "S2"], status="disputed")])


def run_check(tmp_path, narration, fmt="youtube", limits=None, wpm=150):
    d = research(tmp_path)
    write(tmp_path / "script" / "v1.md", HEAD + narration)
    return script.check(tmp_path / "script" / "v1.md", d, fmt=fmt, limits=limits, wpm=wpm)[0]


def test_clean_script_passes(tmp_path):
    r = run_check(tmp_path, "The Lok Sabha passed it on 1 December. [C1]\n\n"
                            "PRS estimates 824 seats. [C2]\n\n"
                            "As PRS notes, Ambedkar called \"one man, one vote and one vote, one value\" the principle. [C3]\n\n"
                            "According to LiveLaw, the vote was close. [C4]\n\n"
                            "Imagine a school with 10 classrooms. [hypothetical]\n\n"
                            "Both answers sound fair.\n")
    assert r.ok, r.errors


def test_untagged_statistic_fails(tmp_path):
    r = run_check(tmp_path, "Seats rise by 50 per cent.\n")
    assert any("has a number and a percentage but no claim tag" in e for e in r.errors)


@pytest.mark.parametrize("text,kind", [("It passed in December.", "a date"),
                                       ('He said "no".', "a quotation")])
def test_untagged_date_and_quotation_fail(tmp_path, text, kind):
    assert any(kind in e for e in run_check(tmp_path, text + "\n").errors)


def test_unknown_claim_and_source_tag_fail(tmp_path):
    errs = run_check(tmp_path, "It passed. [C9]\n\nIt passed. [S1]\n").errors
    assert any("unknown claim(s) C9" in e for e in errs)
    assert any("[S1] is a source tag" in e for e in errs)


def test_misquotation_fails(tmp_path):
    r = run_check(tmp_path, 'As PRS notes, Ambedkar said "one man, one vote, one value". [C3]\n')
    assert any("use its exact words" in e for e in r.errors)


def test_single_source_must_be_named(tmp_path):
    r = run_check(tmp_path, "There would be 824 seats. [C2]\n")
    assert any("rests on one source" in e for e in r.errors)


def test_disputed_claim_must_be_hedged(tmp_path):
    assert any("C4 is disputed" in e for e in run_check(tmp_path, "The vote was close. [C4]\n").errors)


def test_cue_markers(tmp_path):
    errs = run_check(tmp_path, "It passed {#vote}. [C1]\n\nIt passed {#vote}. [C1]\n\nIt passed {#Bad-Name}. [C1]\n").errors
    assert any("{#vote} is already used" in e for e in errs)
    assert any("{#Bad-Name} must be lowercase" in e for e in errs)


def test_length_over_the_format_limit_fails(tmp_path):
    words = " ".join(["word"] * 200) + ".\n"                       # 80 s at 150 wpm
    assert any("allows 60 s" in e for e in run_check(tmp_path, words, fmt="reel", limits={"max_seconds": 60}).errors)
    assert run_check(tmp_path, words, fmt="reel", limits={"max_seconds": 180}).ok


def test_generated_sounding_text_warns(tmp_path):
    r = run_check(tmp_path, "Let's delve into this rich tapestry.\n")
    assert r.ok and any("delve" in w for w in r.warnings)


def test_narration_strips_tags_and_skips_directions(tmp_path):
    write(tmp_path / "v1.md", HEAD + "Seats rise {#up} by half. [C1] [C2]\n\n*Visual: bars.*\nNot narration.\n")
    s = script.parse(tmp_path / "v1.md")
    assert s.narration() == "## Scene 1: Hook\n\nSeats rise by half.\n"
    assert s.paragraphs[0].claims == ["C1", "C2"] and s.paragraphs[0].cues == ["up"]


def test_new_version_never_overwrites(tmp_path):
    d = tmp_path / "script" / "youtube"
    v1 = script.new_version(d, fmt="youtube", title="T")
    assert v1.name == "v1.md" and "FILL" in v1.read_text()
    v1.write_text(v1.read_text().replace("FILL", "Done."))
    v2 = script.new_version(d, fmt="youtube", title="T")
    assert v2.name == "v2.md" and "(YouTube script, v2)" in v2.read_text() and "Done." in v2.read_text()
    assert "Done." in v1.read_text() and script.latest(d) == v2


def episode_at_script(root):
    ep = episodes.create(root, "How a Bill Becomes Law", category="parliament", formats=["youtube"])
    write(ep.dir / "topic.md", FILLED_TOPIC)
    ep.run("topic", None, validators.topic)
    ep.approve("topic", by="creator", note="test")
    research(ep.dir)
    ep.run("research", None, validators.RECORDABLE["research"])
    return ep


def test_record_runs_the_check_and_template_fails(root):
    ep = episode_at_script(root)
    script.new_version(ep.dir / "script" / "youtube", fmt="youtube", title="T")
    with pytest.raises(StageFailed, match="FILL"):
        ep.run("script", "youtube", validators.RECORDABLE["script"])


def test_approved_version_cant_be_overwritten(root):
    ep = episode_at_script(root)
    v1 = ep.dir / "script" / "youtube" / "v1.md"
    write(v1, HEAD + "The Lok Sabha passed it on 1 December. [C1]\n")
    assert ep.run("script", "youtube", validators.RECORDABLE["script"]) == "done"
    ep.approve("script:youtube", by="creator", note="test")
    assert ep.approval_valid("script:youtube")

    v1.write_text(v1.read_text() + "\nA quiet edit.\n")                      # editing the approved version
    assert not ep.approval_valid("script:youtube")
    with pytest.raises(StageFailed, match="v1.md was approved and has been changed"):
        ep.run("script", "youtube", validators.RECORDABLE["script"])

    write(v1, HEAD + "The Lok Sabha passed it on 1 December. [C1]\n")       # restored: approval is back
    assert ep.approval_valid("script:youtube")
    v2 = script.new_version(ep.dir / "script" / "youtube", fmt="youtube", title="T")
    v2.write_text(v2.read_text() + "\nThe Rajya Sabha passed it too. [C1]\n")
    assert not ep.approval_valid("script:youtube")                          # v2 cancels the approval
    assert ep.run("script", "youtube", validators.RECORDABLE["script"]) == "done"
    assert ep.phase("youtube") == "SCRIPT_DRAFTED"


def test_stray_file_in_script_folder_fails(root):
    ep = episode_at_script(root)
    write(ep.dir / "script" / "youtube" / "v1.md", HEAD + "It passed. [C1]\n")
    write(ep.dir / "script" / "youtube" / "final.md", "x")
    r, _ = script.check_episode(ep, "youtube")
    assert any("only v<n>.md files" in e for e in r.errors)


def test_cli_new_check_text(root, capsys):
    ep = episode_at_script(root)
    a = ["--root", str(root), "script"]
    assert main(a + ["check", ep.id, "--format", "youtube"]) == 1            # no script yet
    assert main(a + ["new", ep.id, "--format", "youtube"]) == 0
    assert main(a + ["check", ep.id, "--format", "youtube"]) == 1            # template: FILL
    write(ep.dir / "script" / "youtube" / "v1.md", HEAD + "It passed on 1 December. [C1]\n")
    capsys.readouterr()
    assert main(a + ["check", ep.id, "--format", "youtube"]) == 0
    assert "0 error(s)" in capsys.readouterr().out
    assert main(a + ["text", ep.id, "--format", "youtube"]) == 0
    assert capsys.readouterr().out == "## Scene 1: Hook\n\nIt passed on 1 December.\n"


def test_new_version_refuses_an_existing_file(tmp_path, monkeypatch):
    d = tmp_path / "script" / "youtube"
    v1 = script.new_version(d, fmt="youtube", title="T")
    v1.write_text("approved words")
    monkeypatch.setattr(script, "versions", lambda _d: [])           # e.g. two runs at once
    with pytest.raises(FileExistsError):
        script.new_version(d, fmt="youtube", title="T")
    assert v1.read_text() == "approved words"
