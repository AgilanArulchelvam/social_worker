# Social Worker: rules for Claude

**Start with [docs/DECISIONS.md](docs/DECISIONS.md)** (current rules and project stage), then
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).

Social Worker is a documentary channel (YouTube long-form, Instagram Reels, YouTube Shorts) made
with HTML/CSS/SVG + GSAP scenes, HyperFrames rendering, ElevenLabs narration and ffmpeg.

- **Stage:** see DECISIONS.md "Project stage". Work packages run in order (IMPLEMENTATION_PLAN.md);
  a WP is done only with evidence (tests, `sw doctor`, a render). Commands: docs/WORKFLOW.md.
- **`sw approve`** records the creator's decision: run it only after the creator has said yes, and put
  where they said it in `--note`.
- **Independent from The Coding Mechanic** (`../thecoding_mechanic/`): never read its config or
  content for this channel, never change it except in an approved WP-T task, and never use its accounts.
- **Accuracy:** never invent facts, statistics, quotations, people, places or events. Every factual
  claim needs a recorded source.
- **Approvals:** the creator approves the topic, research + script, storyboard, final video and every
  publish. Never change an approved script: create a new version.
- **Honesty:** never say a feature works without a test or a real run; never claim a commit or push
  that didn't happen.
- **Git:** commit and push when the creator asks, and whenever the creator approves something
  (after `sw approve` or any other recorded approval), commit and push that work at once. Never
  commit otherwise.
- **Recording decisions:** update docs/DECISIONS.md and the one file that defines the rule.
