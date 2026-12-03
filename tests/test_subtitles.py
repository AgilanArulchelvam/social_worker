from sw import subtitles as st


def test_wrap_balances_two_lines_and_prefers_punctuation():
    assert st.wrap("short", 22) == ["short"]
    a, b = st.wrap("Why are some people supporting it, while others are opposing it?", 42)
    assert a.endswith("it,") and len(a) <= 42 and len(b) <= 42
    assert st.wrap("x" * 30, 10) is None


def test_wrap_does_not_strand_numbers_or_articles():
    a, _ = st.wrap("And what does a decision made nearly 50 years ago have to do with all of this?", 42)
    assert not a.endswith("50") and not a.endswith(" a")


def test_chunks_keep_sentences_and_fit():
    text = "Think about what that means. Even if one state's population grew much faster than another's, the distribution of seats would stay frozen."
    parts = st.chunks(text, 22)
    assert parts[0] == "Think about what that means."
    assert " ".join(parts) == text
    assert all(st.wrap(p, 22) for p in parts)


def test_place_uses_pauses_else_character_shares():
    texts = ["aaaa aaaa.", "bbbb bbbb."]
    timed = st.place(texts, 10.0, 14.0, [(11.6, 12.4)])
    assert timed == [(10.0, 12.0), (12.0, 14.0)]
    shared = st.place(["aaaaaaaaaaaaaaaaaaa.", "bbbbbbbbbbbbbbbbbbb."], 0.0, 4.0, [])
    assert shared[0][1] == 2.0


def test_build_files_and_holds():
    timing = {"duration": 10.0, "paragraphs": [{"n": 1, "start": 0.0, "end": 3.0}, {"n": 2, "start": 3.2, "end": 6.0}]}
    cues = st.build(["One line here.", "And another line."], timing, 42)
    assert [c["lines"] for c in cues] == [["One line here."], ["And another line."]]
    assert cues[0]["end"] == 3.2 and cues[1]["end"] == 6.35          # held into the pause, not over the next
    srt = st.srt(cues)
    assert srt.startswith("1\n00:00:00,000 --> 00:00:03,200\nOne line here.\n\n2\n")
    assert st.vtt(cues).startswith("WEBVTT\n\n00:00:00.000 --> 00:00:03.200\n")
    ass = st.ass(cues, width=1080, height=1920, zone={"top": 288, "bottom": 672, "left": 120, "right": 192},
                 cap={"font": "Inter SemiBold", "size_px": 60, "box_px": 14, "lift_px": 24},
                 colours={"paper": "#EFE9DD", "night": "#14171B"})
    assert "PlayResY: 1920" in ass and ",2,120,192,696,1" in ass
    assert "Dialogue: 0,0:00:00.00,0:00:03.20,Caption,,0,0,0,,One line here." in ass


def test_build_refuses_mismatched_timing():
    import pytest
    with pytest.raises(st.SubtitleError):
        st.build(["a", "b"], {"duration": 1, "paragraphs": [{"n": 1, "start": 0, "end": 1}]}, 42)
