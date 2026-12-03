"""WP6: narration takes. Sections are whole scenes within the configured length; a take is tied to
the exact text it voices; editing one section keeps the other takes; takes are never overwritten."""
import subprocess
from types import SimpleNamespace

import pytest

from sw import voice
from tests.conftest import write

VOICE = {"voice_id": "v", "model": "m", "settings": {}, "words_per_minute": 60,
         "section_seconds": {"min": 10, "max": 30}, "pronunciations": {}}


def scene(n, *paras):
    return f"## Scene {n}: S{n}\n\n**Voiceover**\n\n" + "\n\n".join(paras) + "\n\n"


def words(n, w="word"):
    return " ".join([w] * n) + "."


def script(path, *scenes):
    write(path, "# T (YouTube script, v1)\n\n---\n\n" + "".join(scenes))
    return path


def test_sections_are_whole_scenes_within_limits(tmp_path):
    # 60 wpm: 1 word = 1 s. min 10, max 30
    p = script(tmp_path / "v1.md", scene(1, words(5)), scene(2, words(8)), scene(3, words(20)), scene(4, words(4)))
    secs = voice.split(p, VOICE)
    assert [s.scenes for s in secs] == [["Scene 1: S1", "Scene 2: S2"], ["Scene 3: S3", "Scene 4: S4"]]
    assert [(s.first, s.last) for s in secs] == [(1, 2), (3, 4)]


def test_a_long_scene_is_split_at_paragraphs(tmp_path):
    p = script(tmp_path / "v1.md", scene(1, words(20), words(20), words(20)))
    secs = voice.split(p, VOICE)
    assert len(secs) == 3 and all(s.words <= 30 for s in secs)


def test_editing_one_section_changes_only_its_key(tmp_path):
    a = voice.split(script(tmp_path / "a.md", scene(1, words(20)), scene(2, words(20))), VOICE)
    b = voice.split(script(tmp_path / "b.md", scene(1, words(20)), scene(2, words(19) + " Changed.")), VOICE)
    assert a[0].key == b[0].key and a[1].key != b[1].key


def test_voice_and_pronunciation_change_the_key(tmp_path):
    p = script(tmp_path / "v1.md", scene(1, "Say Kanimozhi now, " + words(15)))
    base = voice.split(p, VOICE)[0]
    assert voice.split(p, {**VOICE, "voice_id": "other"})[0].key != base.key
    spoken = voice.split(p, {**VOICE, "pronunciations": {"Kanimozhi": "Kani-mo-zhi"}})[0]
    assert "Kani-mo-zhi" in spoken.text and spoken.key != base.key


# ---------- import and check, with a synthetic take ----------
@pytest.fixture
def ep(root, tmp_path):
    d = tmp_path / "episodes" / "001-x"
    script(d / "script" / "youtube" / "v1.md", scene(1, words(300)), scene(2, words(300)))
    return SimpleNamespace(root=root, dir=d, id="001-x")


@pytest.fixture
def mp3(tmp_path):
    f = tmp_path / "tone.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "sine=frequency=220:duration=1.5", str(f)], check=True)
    return f


def test_import_records_the_take_and_check_passes(ep, mp3):
    secs = voice.plan(ep, "youtube")
    for s in secs:
        e = voice.import_take(ep, "youtube", s.id, file=mp3, flow_id="flow-1")
        assert abs(e["seconds"] - 1.5) < 0.1 and e["key"] == s.key
    _, use, problems = voice.chosen(ep, "youtube")
    assert not problems and set(use) == {s.id for s in secs}
    assert (ep.dir / "voice" / "youtube.json").exists()


def test_check_fails_without_takes_and_after_a_text_change(ep, mp3):
    assert voice.chosen(ep, "youtube")[2]
    for s in voice.plan(ep, "youtube"):
        voice.import_take(ep, "youtube", s.id, file=mp3)
    script(ep.dir / "script" / "youtube" / "v1.md", scene(1, words(300)), scene(2, words(299) + " Changed."))
    _, use, problems = voice.chosen(ep, "youtube")
    assert len(problems) == 1 and "no take for its current text" in problems[0] and len(use) == 1


def test_a_second_take_never_overwrites_the_first(ep, mp3):
    s = voice.plan(ep, "youtube")[0]
    a = voice.import_take(ep, "youtube", s.id, file=mp3)
    b = voice.import_take(ep, "youtube", s.id, file=mp3)
    assert a["file"] != b["file"] and (ep.dir / "audio" / "youtube" / "takes" / a["file"]).exists()
    assert voice.chosen(ep, "youtube")[1][s.id]["take"] == 2


def test_missing_or_changed_take_file_fails(ep, mp3):
    s = voice.plan(ep, "youtube")[0]
    e = voice.import_take(ep, "youtube", s.id, file=mp3, flow_id="flow-9")
    f = ep.dir / "audio" / "youtube" / "takes" / e["file"]
    f.write_bytes(f.read_bytes() + b"x")
    assert any("has changed" in p for p in voice.chosen(ep, "youtube")[2])
    f.unlink()
    assert any("flow-9" in p and "don't regenerate" in p for p in voice.chosen(ep, "youtube")[2])


def test_a_non_audio_file_is_refused(ep, tmp_path):
    bad = tmp_path / "bad.mp3"
    bad.write_text("not audio")
    with pytest.raises(voice.VoiceError, match="not a readable audio file"):
        voice.import_take(ep, "youtube", "s01", file=bad)
    assert not list((ep.dir / "audio" / "youtube" / "takes").iterdir())


# ---------- tone directions ----------
V4 = {**VOICE, "model": "eleven_v4"}


def test_directions_go_before_their_paragraph_and_change_only_that_key(tmp_path):
    p = script(tmp_path / "v1.md", scene(1, words(20)), scene(2, words(20)))
    plain = voice.split(p, V4)
    tagged = voice.split(p, V4, {"2": "[curious]"})
    assert tagged[1].text.startswith("[curious] word") and tagged[0].key == plain[0].key and tagged[1].key != plain[1].key


@pytest.mark.parametrize("directions,model,msg", [
    ({"1": "[serious]"}, "eleven_multilingual_v2", "need a model that performs them"),
    ({"9": "[serious]"}, "eleven_v4", "the script has paragraphs 1-2"),
    ({"1": "serious"}, "eleven_v4", "must be tags like"),
    ({"1": "[serious] and more words"}, "eleven_v4", "must be tags like")])
def test_bad_directions_are_refused(tmp_path, directions, model, msg):
    p = script(tmp_path / "v1.md", scene(1, words(20)), scene(2, words(20)))
    with pytest.raises(voice.VoiceError, match=msg):
        voice.split(p, {**VOICE, "model": model}, directions)


def test_directions_for_an_older_script_are_refused(ep):
    write(ep.dir / "voice" / "youtube.directions.json", '{"script": "v0", "paragraphs": {}}')
    with pytest.raises(voice.VoiceError, match="written for script v0"):
        voice.plan(ep, "youtube")
