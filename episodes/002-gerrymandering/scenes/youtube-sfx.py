#!/usr/bin/env python3
"""Sound-effect cues for 002-gerrymandering (YouTube), timed to the scenes' own event keys (the K tables in
scenes/youtube-*.js, which are paragraph starts from audio/youtube/timing.json plus fixed offsets).
Sounds are synthesised by the cinematic-film skill's build_sfx.py (no samples, nothing to license).
Rule from the skill's sound guide: effects are felt, not noticed; the voice always wins.

  python3 episodes/002-gerrymandering/scenes/youtube-sfx.py      # writes audio/youtube/sfx/sfx_cues.json
"""
import json, pathlib, re

EP = pathlib.Path(__file__).resolve().parents[1]
tm = json.loads((EP / "audio/youtube/timing.json").read_text())
P = {p["n"]: p["start"] for p in tm["paragraphs"]}
SC = [s["start"] for s in tm["scenes"]]
dur = tm["duration"] + 3.0          # the closing hold (storyboard hold_after)
cues = []
def c(kind, t, gain, **kw): cues.append(dict(type=kind, t=round(t, 3), gain=gain, **kw))

for s in SC[1:]: c("whoosh", s - 0.15, 0.45)                       # every scene change
# Scene 1
c("whoosh", P[4] - 0.1, 0.4); c("impact", P[4] + 1.6, 0.3)          # cut to the aerial, board flips
for n in (6, 7): c("marker", P[n] + 0.7, 0.25)                      # questions struck through
c("impact", P[8], 0.3); c("shimmer", P[10] - 0.2, 0.3)              # "No." / the lines glow
# Scene 2
c("pencil", P[13] + 0.8, 0.22, dur=0.9)
for r in range(5): c("pop", P[14] - 0.6 + r * 0.12, 0.16); c("pop", P[15] + 0.6 + r * 0.25, 0.22)
c("marker", P[17], 0.25); c("pencil", P[19], 0.45, dur=3.0); c("boom", P[20], 0.5)
# Scene 3 (core map)
c("pencil", P[24], 0.28, dur=1.0); c("ticks", P[24] + 1.5, 0.28)
c("shimmer", P[25] + 0.7, 0.22); c("pencil", P[25] + 1.9, 0.28, dur=1.0); c("ticks", P[26], 0.28)
c("marker", P[29] + 0.2, 0.32); c("impact", P[30], 0.28)
c("pencil", P[31] + 0.2, 0.28, dur=1.2); c("ticks", P[33], 0.28); c("impact", P[34], 0.38)
# Scene 4 (packing and cracking)
c("slide", P[39], 0.25); c("impact", P[41], 0.28); c("slide", P[43], 0.25)
for i in range(3): c("snip", P[44] + 2.2 + i * 0.18, 0.35)
c("stamp", P[48], 0.3); c("impact", P[49], 0.38)
# Scene 5 (1812)
c("pop", P[51], 0.25); c("slide", P[53], 0.38); c("whoosh", P[53] + 2.6, 0.3)
c("stamp", P[54], 0.45); c("impact", P[55], 0.35); c("pencil", P[56] + 1.2, 0.3, dur=2.0); c("whoosh", P[57] - 0.4, 0.3)
# Scene 6 (why it matters)
c("pop", P[61], 0.22); c("marker", P[63], 0.28); c("clock", P[64], 0.22, dur=4.0)
c("drop", P[66] + 0.4, 0.25); c("stamp", P[66] + 1.3, 0.25)
# Scene 7 (can it be stopped)
for i in range(3): c("stamp", P[70] + 0.8 + i * 2.2, 0.5)
c("impact", P[73], 0.32); c("shimmer", P[77], 0.28)
# Scene 8 (India)
c("click", P[81] + 1.2, 0.5); c("impact", P[81] + 1.25, 0.25)       # the lock snaps shut
c("marker", P[82], 0.22); c("stamp", P[84] + 0.3, 0.5)
c("shimmer", P[85] + 0.3, 0.3); c("impact", P[85] + 0.3, 0.3)
c("click", P[86] + 1.0, 0.5); c("boom", P[87], 0.4); c("slide", P[89] + 0.6, 0.28)
for n in (96, 97, 98, 99): c("pop", P[n] + 0.15, 0.38)
# Scene 9 (closing)
c("shimmer", P[101] + 0.6, 0.28); c("riser", P[105] - 1.3, 0.28, dur=1.2)
c("impact", P[105], 0.3); c("impact", P[106], 0.38)
# the key-point cards: a soft tick as each one lands
kp = (EP / "scenes/youtube-keypoints.js").read_text()
for n in re.findall(r"^\s*\[(\d+), ", kp, re.M): c("tick", P[int(n)] + 0.15, 0.14)

cues.sort(key=lambda x: x["t"])
out = EP / "audio/youtube/sfx"; out.mkdir(parents=True, exist_ok=True)
(out / "sfx_cues.json").write_text(json.dumps({"duration": dur, "cues": cues, "room_tone": [[0, dur - 3.4]]}, indent=1))
print(f"{len(cues)} cues -> {out / 'sfx_cues.json'}")
