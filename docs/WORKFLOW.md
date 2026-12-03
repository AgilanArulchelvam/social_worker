# Workflow: how to use the production line

This file says **how to run** things. The rules are in [DECISIONS.md](DECISIONS.md) and the design
is in [ARCHITECTURE.md](ARCHITECTURE.md). It grows with each work package: only commands that exist
are listed here.

## Setup (once per machine)
```powershell
uv venv .venv --python 3.13
uv pip install --python .venv\Scripts\python.exe -e ".[dev]"
npm ci                                  # hyperframes, gsap, playwright, fonts (pinned in package-lock.json)
npx playwright install chromium
npm run vendor                          # only after changing a pinned browser package; updates visuals/vendor/
.venv\Scripts\sw doctor                 # must end with "0 failing"
.venv\Scripts\python -m pytest          # all tests pass
```
`sw` is `.venv\Scripts\sw` (or `.venv\Scripts\python -m sw`).

## An episode, stage by stage
| Step | Who | Command |
|---|---|---|
| Create | Claude, when the creator gives or picks a topic | `sw new "<title>" --category <category> [--formats youtube,reel]` |
| Topic brief | Claude fills `episodes/<id>/topic.md` | `sw record <id> topic` (fails while any FILL is left) |
| Topic approval | **The creator** says yes; then Claude records it | `sw approve <id> topic --note "<where the creator said yes>"` |
| Research | Claude writes `research/` | `sw record <id> research` (full checks arrive in WP2) |
| Script per format | Claude writes `script/<format>/v1.md` (never edits an approved version: adds v2) | `sw record <id> script --format <format>` |
| Script approval | **The creator** | `sw approve <id> script:<format> --note "..."` (covers the research too) |
| Storyboard | Claude | `sw record <id> storyboard --format <format>`, then `sw approve <id> storyboard:<format> --note "..."` |
| Later stages | `sw` itself | Added in WP6 to WP9 |

At any time: `sw status` (all episodes) or `sw status <id>` (stages, approvals, costs).

## What happens when something changes or fails
- A stage that already finished is **skipped** if nothing it reads, writes or depends on has changed.
- Changing an approved file (topic, research, script, storyboard, final package) **cancels the
  approval**. The stages after it refuse to run until it's approved again.
- A failed stage is recorded with its error, and running it again resumes from there.
- An interrupted run leaves `state.json` intact. If a crash leaves a lock behind, `sw unlock <id>`
  removes it (locks older than `lock_stale_hours` are cleared automatically).
