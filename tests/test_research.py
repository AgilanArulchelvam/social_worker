"""WP2: research checks. Each rule in docs/RESEARCH_STANDARD.md is caught when broken."""
import json

import pytest

from sw import episodes, research, validators
from sw.cli import main
from sw.state import StageFailed
from tests.conftest import FILLED_TOPIC, write

FILLED_MD = "# Research\n\n## Central question\nWho decides?\n"


def src(i, publisher="PRS", kind="research", excerpt="The Bill increases seats by 50%.", **kw):
    return {"id": i, "url": f"https://example.org/{i}", "title": f"Source {i}", "publisher": publisher,
            "accessed": "2026-12-03", "kind": kind, "excerpt": excerpt, **kw}


def claim(i, sources, type="fact", **kw):
    return {"id": i, "statement": "Seats rise by 50 per cent.", "type": type, "status": "verified",
            "sources": sources, **kw}


def setup(tmp_path, sources, claims, md=FILLED_MD):
    d = tmp_path / "research"
    write(d / "sources.json", json.dumps({"sources": sources}))
    write(d / "claims.json", json.dumps({"claims": claims}))
    write(d / "research.md", md)
    return d


def errors(d):
    return research.check(d).errors


def test_valid_research_passes(tmp_path):
    d = setup(tmp_path, [src("S1"), src("S2", publisher="LiveLaw", kind="news")],
              [claim("C1", ["S1"]), claim("C2", ["S1", "S2"], type="statistic")])
    r = research.check(d)
    assert r.ok, r.errors


def test_claim_without_source_is_caught(tmp_path):
    d = setup(tmp_path, [src("S1")], [claim("C1", [])])
    assert any("C1: no source" in e for e in errors(d))


def test_unknown_source_is_caught(tmp_path):
    d = setup(tmp_path, [src("S1")], [claim("C1", ["S9"])])
    assert any("unknown source(s) S9" in e for e in errors(d))


def test_unbacked_quotation_is_caught(tmp_path):
    s = [src("S1", excerpt='Ambedkar said "one man, one vote, one value" was the principle.'),
         src("S2", publisher="Other", excerpt="Something else entirely.")]
    good = claim("C1", ["S1", "S2"], type="quotation", quote="one man, one vote, one value")
    bad = claim("C2", ["S1", "S2"], type="quotation", quote="one person, one vote")
    missing = claim("C3", ["S1", "S2"], type="quotation")
    errs = errors(setup(tmp_path, s, [good, bad, missing]))
    assert not any(e.startswith("C1") for e in errs)
    assert any("C2: no cited source's excerpt contains" in e for e in errs)
    assert any("C3: a quotation needs" in e for e in errs)


def test_quotation_matches_despite_curly_quotes_and_spacing(tmp_path):
    s = [src("S1", excerpt="the principle of “one man,  one vote”"), src("S2", publisher="Bee")]
    assert not errors(setup(tmp_path, s, [claim("C1", ["S1", "S2"], type="quotation", quote='"one man, one vote"')]))


def test_single_source_statistic_is_caught(tmp_path):
    d = setup(tmp_path, [src("S1", kind="news")], [claim("C1", ["S1"], type="statistic")])
    errs = errors(d)
    assert any("C1: a statistic needs" in e for e in errs)
    assert any("C1: high-stakes statistic has 1 independent" in e for e in errs)


def test_single_source_statistic_allowed_when_marked(tmp_path):
    d = setup(tmp_path, [src("S1", kind="research")], [claim("C1", ["S1"], type="statistic", single_source=True)])
    assert not errors(d)


def test_same_publisher_or_derived_story_is_not_independent(tmp_path):
    s = [src("S1", publisher="PTI", kind="news"), src("S2", publisher="pti ", kind="news"),
         src("S3", publisher="Paper", kind="news", derived_from="S1")]
    errs = errors(setup(tmp_path, s, [claim("C1", ["S1", "S2", "S3"], type="allegation")]))
    assert any("C1: high-stakes allegation has 1 independent" in e for e in errs)


def test_official_source_satisfies_statistic_rule_but_not_independence(tmp_path):
    d = setup(tmp_path, [src("S1", kind="official")], [claim("C1", ["S1"], type="statistic")])
    errs = errors(d)
    assert not any("a statistic needs" in e for e in errs)
    assert any("high-stakes" in e for e in errs)


def test_excerpt_must_be_in_archived_page(tmp_path):
    s = [src("S1", archive="archive/S1.txt", excerpt="The Bill increases seats by 50%."),
         src("S2", publisher="Xen", archive="archive/S2.txt", excerpt="Words that are not on the page.")]
    d = setup(tmp_path, s, [claim("C1", ["S1", "S2"])])
    write(d / "archive/S1.txt", "Header\nThe Bill   increases seats\nby 50%. Footer")
    write(d / "archive/S2.txt", "A different page.")
    errs = errors(d)
    assert not any(e.startswith("S1") for e in errs)
    assert any("S2: excerpt is not in its archived page text" in e for e in errs)


def test_schema_and_fill_problems_are_reported(tmp_path):
    d = setup(tmp_path, [{"id": "S1"}], [claim("C1", ["S1"])], md="## Central question\nFILL\n")
    errs = errors(d)
    assert any(e.startswith("sources:") for e in errs)
    assert any("FILL" in e for e in errs)


def test_warnings_for_unused_and_disputed(tmp_path):
    d = setup(tmp_path, [src("S1"), src("S2", publisher="Bee")],
              [claim("C1", ["S1"], status="disputed")])
    r = research.check(d)
    assert r.ok
    assert any("S2: not cited" in w for w in r.warnings)
    assert any("C1: status disputed" in w for w in r.warnings)


def test_record_research_runs_the_check(root):
    ep = episodes.create(root, "How a Bill Becomes Law", category="parliament", formats=["youtube"])
    write(ep.dir / "topic.md", FILLED_TOPIC)
    ep.run("topic", None, validators.topic)
    ep.approve("topic", by="creator", note="test")
    setup(ep.dir, [src("S1", kind="news")], [claim("C1", ["S1"], type="statistic")])
    with pytest.raises(StageFailed, match="statistic needs"):
        ep.run("research", None, validators.RECORDABLE["research"])
    setup(ep.dir, [src("S1", kind="news")], [claim("C1", ["S1"])])
    assert ep.run("research", None, validators.RECORDABLE["research"]) == "done"


def test_cli_init_and_check(root, capsys):
    ep = episodes.create(root, "How a Bill Becomes Law", category="parliament", formats=["youtube"])
    assert main(["--root", str(root), "research", "init", ep.id]) == 0
    assert (ep.dir / "research" / "research.md").exists()
    assert main(["--root", str(root), "research", "init", ep.id]) == 0      # never overwrites
    assert main(["--root", str(root), "research", "check", ep.id]) == 1     # empty templates fail
    assert "FAIL" in capsys.readouterr().out
