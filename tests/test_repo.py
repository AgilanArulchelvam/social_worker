"""Checks on the real repository: vendored files, isolation, and the CLI end to end."""
from sw import cli, doctor
from tests.conftest import FILLED_TOPIC, REPO, write


def test_vendored_files_match_manifest():
    (level, name, detail), = doctor.check_vendor(REPO)
    assert level == doctor.OK, detail


def test_no_reference_to_the_other_channel():
    (level, name, detail), = doctor.check_isolation(REPO)
    assert level == doctor.OK, detail


def test_cli_end_to_end(root, capsys):
    assert cli.main(["--root", str(root), "new", "Monsoon floods in Assam", "--category", "disasters",
                     "--formats", "youtube,reel"]) == 0
    assert "001-monsoon-floods-in-assam" in capsys.readouterr().out
    assert cli.main(["--root", str(root), "record", "1", "topic"]) == 1          # template not filled
    assert "FILL" in capsys.readouterr().err
    write(root / "episodes" / "001-monsoon-floods-in-assam" / "topic.md", FILLED_TOPIC)
    assert cli.main(["--root", str(root), "record", "1", "topic"]) == 0
    assert cli.main(["--root", str(root), "approve", "1", "topic", "--note", "creator: yes"]) == 0
    assert cli.main(["--root", str(root), "record", "1", "voice", "--format", "reel"]) == 1   # not hand-written
    capsys.readouterr()
    assert cli.main(["--root", str(root), "status", "1"]) == 0
    out = capsys.readouterr().out
    assert "youtube  TOPIC_APPROVED" in out and "topic" in out and "valid" in out
