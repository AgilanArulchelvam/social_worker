import json
import os

import pytest

from sw import jsonio


def test_atomic_write_keeps_old_file_when_rename_fails(tmp_path, monkeypatch):
    p = tmp_path / "state.json"
    jsonio.write_json_atomic(p, {"v": 1})

    def boom(*a, **k):
        raise OSError("disk pulled out")
    monkeypatch.setattr(os, "replace", boom)
    with pytest.raises(OSError):
        jsonio.write_json_atomic(p, {"v": 2})
    assert json.loads(p.read_text(encoding="utf-8")) == {"v": 1}
    assert [f.name for f in tmp_path.iterdir()] == ["state.json"]       # no temp file left behind


def test_atomic_write_keeps_old_file_when_data_cant_be_serialised(tmp_path):
    p = tmp_path / "state.json"
    jsonio.write_json_atomic(p, {"v": 1})
    with pytest.raises(TypeError):
        jsonio.write_json_atomic(p, {"v": object()})
    assert json.loads(p.read_text(encoding="utf-8")) == {"v": 1}
    assert len(list(tmp_path.iterdir())) == 1


def test_hash_path(tmp_path):
    d = tmp_path / "research"
    d.mkdir()
    assert jsonio.hash_path(d) is None                     # empty folder isn't an output
    (d / ".gitkeep").write_text("")
    assert jsonio.hash_path(d) is None                     # placeholders don't count
    (d / "a.md").write_text("one", encoding="utf-8")
    h1 = jsonio.hash_path(d)
    assert h1
    (d / "a.md").write_text("two", encoding="utf-8")
    assert jsonio.hash_path(d) != h1
    (d / "a.md").write_text("one", encoding="utf-8")
    assert jsonio.hash_path(d) == h1                       # content, not timestamps
    (d / "a.md").rename(d / "b.md")
    assert jsonio.hash_path(d) != h1                       # names count too
    assert jsonio.hash_path(tmp_path / "missing") is None
