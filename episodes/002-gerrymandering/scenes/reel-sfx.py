#!/usr/bin/env python3
"""Sound-effect cues for 002-gerrymandering (Reel), timed to the scenes' event keys (scenes/reel-*.js:
paragraph starts from audio/reel/timing.json plus fixed offsets). Synthesised by the cinematic-film
skill's build_sfx.py (no samples, nothing to license). Effects are felt, not noticed; the voice wins.

  python3 episodes/002-gerrymandering/scenes/reel-sfx.py      # writes audio/reel/sfx/sfx_cues.json
"""
import json, pathlib

EP = pathlib.Path(__file__).resolve().parents[1]
tm = json.loads((EP / "audio/reel/timing.json").read_text())
P = {p["n"]: p["start"] for p in tm["paragraphs"]}
SC = {s["id"]: s["start"] for s in tm["scenes"]}
dur = tm["duration"] + 0.2          # the closing hold (storyboard hold_after)
cues = []
def c(kind, t, gain, **kw): cues.append(dict(type=kind, t=round(max(0.0, t), 3), gain=gain, **kw))

for k, s in SC.items():
    if s > 0: c("whoosh", s - 0.15, 0.4)                               # every scene change
# Scene 1: shirts colour, cut to the aerial, the board flips, the question struck out
c("shimmer", max(0.3, P[1] - 0.3), 0.2); c("whoosh", P[2] - 0.45, 0.35)
c("impact", P[2] + 0.9, 0.3); c("marker", P[2] + 2.7, 0.25)
# Scene 2: five lines draw, one district wins its seat
c("pencil", P[3] + 0.3, 0.25, dur=1.6); c("pop", P[4] + 0.4, 0.25); c("tick", P[4] + 0.6, 0.18)
# Scene 3: packing, cracking, 4 seats to 1
c("pencil", P[5] + 2.4, 0.3, dur=1.6); c("impact", P[5] + 4.4, 0.28)
c("pencil", P[6] + 0.2, 0.28, dur=1.8)
for i in range(4): c("pop", P[6] + 3.2 + i * 0.35, 0.18)
for i in range(4): c("tick", P[7] + 1.4 + i * 0.45, 0.22)
c("impact", P[7] + 3.3, 0.32)
# Scene 4: the name
c("shimmer", P[8] + 0.2, 0.22); c("boom", P[9] + 0.1, 0.4)
# Scene 5: a safe seat; the river and the line along it
c("stamp", P[10] + 0.5, 0.25); c("slide", P[11] - 0.3, 0.25); c("pencil", P[11] + 1.0, 0.25, dur=1.4)
# Scene 6: the lines fade; the end card
c("riser", P[12] + 1.0, 0.22, dur=1.2); c("impact", SC["s06_your_turn"] + max(2.6, tm["duration"] - SC["s06_your_turn"] - 0.4), 0.3)
# cards: a soft tick as each lands (scene starts and paragraph starts carry them)
for n in (3, 4, 5, 6, 7, 8, 10, 11): c("tick", P[n] + 0.15, 0.12)

cues.sort(key=lambda x: x["t"])
out = EP / "audio/reel/sfx"; out.mkdir(parents=True, exist_ok=True)
(out / "sfx_cues.json").write_text(json.dumps({"duration": dur, "cues": cues, "room_tone": []}, indent=1))
print(f"{len(cues)} cues -> {out / 'sfx_cues.json'}")
