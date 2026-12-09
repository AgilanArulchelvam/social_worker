"""WP6 alignment: paragraph breaks are chosen from the pauses in a take, in order, near where each
break is expected by character share, preferring longer pauses; scenes start on paragraph starts."""
import subprocess

import pytest

from sw import align


def test_breaks_pick_the_pause_nearest_each_expected_point():
    # three equal paragraphs over 30 s: breaks expected near 10 s and 20 s
    gaps = [(3.0, 3.2), (9.6, 10.3), (14.0, 14.2), (19.8, 20.4), (25.0, 25.2)]
    assert align.breaks([100, 100, 100], gaps, 30.0) == [(9.6, 10.3), (19.8, 20.4)]


def test_a_long_pause_beats_a_slightly_closer_short_one():
    gaps = [(9.9, 10.0), (11.0, 11.8)]
    assert align.breaks([100, 100], gaps, 20.0) == [(11.0, 11.8)]


def test_lead_in_and_tail_silences_are_not_breaks():
    with pytest.raises(align.AlignError, match="need 1 paragraph breaks"):
        align.breaks([50, 50], [(0.0, 0.5), (19.97, 20.0)], 20.0)


def test_scene_times_start_on_their_first_paragraph():
    board = {"scenes": [{"id": "a", "paragraphs": {"from": 1, "to": 1}}, {"id": "b", "paragraphs": {"from": 2, "to": 3}}]}
    paras = [{"n": 1, "start": 0.2, "end": 4}, {"n": 2, "start": 4.5, "end": 8}, {"n": 3, "start": 8.4, "end": 12}]
    assert align.scene_times(board, paras, 12.5) == [{"id": "a", "start": 0.0, "end": 4.5}, {"id": "b", "start": 4.5, "end": 12.5}]


def test_paragraph_times_from_a_real_take(tmp_path):
    # tone 2 s, silence 0.6 s, tone 2 s: two paragraphs split at the pause
    f = tmp_path / "take.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "sine=f=220:d=2", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono",
                    "-f", "lavfi", "-i", "sine=f=220:d=2", "-filter_complex",
                    "[1]atrim=0:0.6[s];[0][s][2]concat=n=3:v=0:a=1", str(f)], check=True)
    times = align.paragraph_times([10, 10], f, 4.6)
    assert abs(times[1]["start"] - 2.6) < 0.1 and abs(times[0]["end"] - 2.0) < 0.1


def test_paragraph_times_from_words_skip_tags_and_use_first_and_last_word():
    words = [{"text": "[calmly]", "start": 0, "end": 0.1}, {"text": "Fifty", "start": 0.2, "end": 0.5},
             {"text": "voters.", "start": 0.6, "end": 1.2}, {"text": "Who", "start": 2.0, "end": 2.2},
             {"text": "draws", "start": 2.3, "end": 2.6}, {"text": "it?", "start": 2.7, "end": 3.0}]
    assert align.paragraph_times_from_words(["Fifty voters.", "Who draws it?"], words) == [
        {"n": 1, "start": 0.2, "end": 1.2}, {"n": 2, "start": 2.0, "end": 3.0}]


def test_paragraph_times_from_words_refuse_a_mismatched_transcript():
    words = [{"text": "something", "start": 0, "end": 1}, {"text": "else", "start": 1, "end": 2}]
    with pytest.raises(align.AlignError, match="paragraph 1"):
        align.paragraph_times_from_words(["Fifty voters.", "Who draws it?"], words)
