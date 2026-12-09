"""Episode state: stages, caching, approvals, locking, history and costs.

Every episode folder has a state.json written only by this module. A stage declares the files it
reads (inputs), the files it writes (outputs) and the config files it depends on. Before a stage
runs, its cache key is computed from the hashes of all of those plus the tool versions. If the
stage already finished with the same key and its outputs are unchanged, it is skipped. That one
rule gives both resume-after-failure and "never redo expensive work".

An approval stores the hashes of what was approved. If any of those files change, the approval
lapses on its own and the stages that need it refuse to run.
"""
from __future__ import annotations

import os
import re
import time
from contextlib import contextmanager
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

from . import config as cfg
from .jsonio import files_under, hash_obj, hash_path, now, read_json, sha256_file, write_json_atomic

STATE_SCHEMA = 1
FORMATS = ("youtube", "reel", "short")
# One episode can have several Reels or Shorts: a variant is "<base>-<name>", e.g. "reel-r5". It has
# its own script, storyboard, narration, render and approvals, and the base format's platform settings.
VARIANT = re.compile(r"^(reel|short)-[a-z0-9]{1,12}$")


def is_format(f) -> bool:
    return f in FORMATS or bool(f and VARIANT.match(f))


def base_format(f: str) -> str:
    """The platform format a format or variant follows: "reel-r5" -> "reel"."""
    if f in FORMATS:
        return f
    if f and VARIANT.match(f):
        return f.partition("-")[0]
    raise ValueError(f"unknown format {f!r}: one of {', '.join(FORMATS)}, or a variant like reel-r5")
SHARED_STAGES = ("topic", "research")
FORMAT_STAGES = ("script", "storyboard", "scenes", "voice", "timing", "render", "qa", "package",
                 "publish", "analytics")
STAGES = SHARED_STAGES + FORMAT_STAGES


@dataclass(frozen=True)
class Spec:
    inputs: tuple[str, ...]          # paths relative to the episode folder
    outputs: tuple[str, ...]
    configs: tuple[str, ...] = ()    # config names whose content is part of the cache key
    gates: tuple[str, ...] = ()      # approvals that must be valid before the stage may run
    after: tuple[str, ...] = ()      # stages that must be done and up to date first


def spec(stage: str, fmt: str | None = None) -> Spec:
    """The inputs, outputs and preconditions of one stage (per format where it applies)."""
    if stage in SHARED_STAGES:
        if fmt is not None:
            raise ValueError(f"stage {stage} is shared by all formats: don't give a format")
    elif stage in FORMAT_STAGES:
        if not is_format(fmt):
            raise ValueError(f"stage {stage} needs a format: one of {', '.join(FORMATS)}, or a variant like reel-r5")
    else:
        raise ValueError(f"unknown stage {stage!r}: one of {', '.join(STAGES)}")
    f = fmt
    script, board = f"script/{f}", f"storyboard/{f}.json"
    takes, timing = f"audio/{f}/takes", f"audio/{f}/timing.json"
    table = {
        "topic": Spec((), ("topic.md",)),
        "research": Spec(("topic.md",), ("research",), gates=("topic",), after=("topic",)),
        "script": Spec(("research",), (script,), gates=("topic",), after=("research",)),
        "storyboard": Spec((script, "research"), (board,), ("visual_style", "platforms"),
                           gates=(f"script:{f}",), after=(f"script:{f}",)),
        "scenes": Spec((board,), (f"scenes/{f}",), ("visual_style", "platforms"),
                       gates=(f"storyboard:{f}",), after=(f"storyboard:{f}",)),
        "voice": Spec((script,), (takes,), ("voice",),
                      gates=(f"script:{f}",), after=(f"script:{f}",)),
        "timing": Spec((takes, board), (timing,), ("voice",),
                       gates=(f"storyboard:{f}",), after=(f"voice:{f}", f"storyboard:{f}")),
        "render": Spec((f"scenes/{f}", timing), (f"renders/{f}",), ("platforms", "production", "visual_style"),
                       after=(f"scenes:{f}", f"timing:{f}")),
        "qa": Spec((f"renders/{f}",), (f"review/{f}/qa",), ("platforms",), after=(f"render:{f}",)),
        "package": Spec((f"renders/{f}", f"review/{f}/qa"), (f"review/{f}/package",), ("account",),
                        after=(f"qa:{f}",)),
        "publish": Spec((f"review/{f}/package",), (f"publish/{f}.json",), ("account",),
                        gates=(f"final:{f}",), after=(f"package:{f}",)),
        "analytics": Spec((f"publish/{f}.json",), (f"analytics/{f}",), after=(f"publish:{f}",)),
    }
    return table[stage]


# gate name -> (the stage it approves, the files approved)
def gate_subject(gate: str) -> tuple[str, tuple[str, ...]]:
    name, _, f = gate.partition(":")
    if name == "topic" and not f:
        return "topic", ("topic.md",)
    if is_format(f):
        if name == "script":
            return f"script:{f}", ("research", f"script/{f}")        # research is approved with the script
        if name == "storyboard":
            return f"storyboard:{f}", (f"storyboard/{f}.json",)
        if name == "final":
            return f"package:{f}", (f"review/{f}/package",)
    raise ValueError(f"unknown gate {gate!r}: topic, script:<format>, storyboard:<format> or final:<format>")


def stage_key(stage: str, fmt: str | None) -> str:
    return f"{stage}:{fmt}" if fmt else stage


def split_key(key: str) -> tuple[str, str | None]:
    stage, _, fmt = key.partition(":")
    return stage, (fmt or None)


class StateError(Exception):
    """A precondition failed (missing approval, earlier stage not done, episode locked)."""


class StageFailed(Exception):
    pass


@dataclass
class Context:
    """What a stage function gets: where things are, and where to report cost and provider."""
    episode: "Episode"
    stage: str
    fmt: str | None
    meta: dict = field(default_factory=dict)       # the stage may set provider, model, cost, notes

    def path(self, rel: str) -> Path:
        return self.episode.dir / rel


class Episode:
    def __init__(self, directory: Path, root: Path | None = None):
        self.dir = Path(directory).resolve()
        self.root = Path(root).resolve() if root else self.dir.parent.parent
        if not (self.dir / "episode.json").exists():
            raise StateError(f"{self.dir} is not an episode folder (no episode.json)")
        self.info = read_json(self.dir / "episode.json")
        cfg.validate("episode", self.info)
        self.id = self.info["id"]
        self.formats = tuple(self.info["formats"])
        self.state_path = self.dir / "state.json"
        self.state = read_json(self.state_path) if self.state_path.exists() else self._empty()

    def _empty(self) -> dict:
        return {"schema": STATE_SCHEMA, "episode": self.id, "stages": {}, "approvals": {}, "history": []}

    # ---------- persistence ----------
    def save(self) -> None:
        write_json_atomic(self.state_path, self.state)

    def log(self, event: str, key: str, **extra) -> None:
        self.state["history"].append({"at": now(), "event": event, "stage": key, **extra})

    # ---------- hashing ----------
    def _hashes(self, rels) -> dict[str, str | None]:
        return {r: hash_path(self.dir / r) for r in rels}

    def _config_hashes(self, names) -> dict[str, str]:
        return {n: cfg.config_hash(self.root, n) for n in names}

    def _key(self, key: str, inputs: dict, configs: dict, tools: dict) -> str:
        return hash_obj({"stage": key, "inputs": inputs, "configs": configs, "tools": tools})

    # ---------- queries ----------
    def check_format(self, stage: str, fmt: str | None) -> None:
        if fmt and fmt not in self.formats:
            raise StateError(f"{self.id} isn't being made for {fmt} (formats: {', '.join(self.formats)})")
        spec(stage, fmt)

    def record(self, key: str) -> dict | None:
        return self.state["stages"].get(key)

    def is_fresh(self, key: str) -> bool:
        """Done, and nothing it read or wrote has changed since."""
        r = self.record(key)
        if not r or r.get("status") != "done":
            return False
        if self._hashes(r["outputs"]) != r["outputs"]:
            return False
        try:
            configs = self._config_hashes(r["configs"])
        except cfg.ConfigError:
            return False
        return self._key(key, self._hashes(r["inputs"]), configs, r.get("tools", {})) == r["key"]

    def approval_valid(self, gate: str) -> bool:
        a = self.state["approvals"].get(gate)
        if not a:
            return False
        _, subject = gate_subject(gate)
        return self._hashes(subject) == a["subject"]

    # ---------- locking ----------
    @contextmanager
    def lock(self):
        path = self.dir / ".lock"
        stale_h = cfg.load(self.root, "production")["lock_stale_hours"]
        try:
            fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        except FileExistsError:
            age_h = (time.time() - path.stat().st_mtime) / 3600
            if age_h < stale_h:
                raise StateError(f"{self.id} is locked by another run ({path.read_text(encoding='utf-8').strip()}). "
                                 f"If no run is active, use: sw unlock {self.id}") from None
            path.unlink()                                       # older than lock_stale_hours: a crashed run
            self.log("stale-lock-removed", "-", age_hours=round(age_h, 1))
            fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(f"pid {os.getpid()} since {now()}\n")
        try:
            yield
        finally:
            try:
                path.unlink()
            except FileNotFoundError:
                pass

    def unlock(self) -> bool:
        path = self.dir / ".lock"
        if path.exists():
            path.unlink()
            self.log("unlocked", "-")
            self.save()
            return True
        return False

    # ---------- running a stage ----------
    def check_ready(self, stage: str, fmt: str | None) -> None:
        self.check_format(stage, fmt)
        s = spec(stage, fmt)
        missing_gates = [g for g in s.gates if not self.approval_valid(g)]
        if missing_gates:
            raise StateError(f"{stage_key(stage, fmt)} needs approval first: {', '.join(missing_gates)} "
                             "(not approved, or changed since it was approved)")
        not_done = [k for k in s.after if not self.is_fresh(k)]
        if not_done:
            raise StateError(f"{stage_key(stage, fmt)} needs these stages done and up to date first: {', '.join(not_done)}")

    def run(self, stage: str, fmt: str | None, fn: Callable[[Context], None], *,
            tools: dict | None = None, force: bool = False) -> str:
        """Run a stage unless an identical run already finished. Returns 'done' or 'skipped'.
        Raises StateError if it isn't allowed to run yet, StageFailed if fn fails."""
        key = stage_key(stage, fmt)
        self.check_format(stage, fmt)
        s = spec(stage, fmt)
        tools = dict(tools or {})
        with self.lock():
            self.check_ready(stage, fmt)
            inputs = self._hashes(s.inputs)
            missing = [p for p, h in inputs.items() if h is None]
            if missing:
                raise StateError(f"{key}: inputs missing or empty: {', '.join(missing)}")
            configs = self._config_hashes(s.configs)
            k = self._key(key, inputs, configs, tools)
            prev = self.record(key) or {}
            if (not force and prev.get("status") == "done" and prev.get("key") == k
                    and self._hashes(prev["outputs"]) == prev["outputs"]):
                self.log("skipped", key, reason="nothing changed since the last successful run")
                self.save()
                return "skipped"

            rec = {"status": "running", "key": k, "inputs": inputs, "configs": configs, "tools": tools,
                   "outputs": {}, "started": now(), "finished": None, "error": None,
                   "attempts": prev.get("attempts", 0) + 1, "failures": prev.get("failures", 0),
                   "provider": None, "cost": None}
            self.state["stages"][key] = rec
            self.log("started", key, attempt=rec["attempts"])
            self.save()

            ctx = Context(self, stage, fmt)
            try:
                fn(ctx)
                outputs = self._hashes(s.outputs)
                empty = [p for p, h in outputs.items() if h is None]
                if empty:
                    raise StageFailed(f"produced no output at: {', '.join(empty)}")
            except Exception as e:                                   # record every failure, then re-raise
                rec.update(status="failed", finished=now(), error=f"{type(e).__name__}: {e}",
                           failures=rec["failures"] + 1, **_meta(ctx.meta))
                self.log("failed", key, error=rec["error"], cost=rec["cost"])
                self.save()
                raise StageFailed(f"{key} failed: {e}") from e
            rec.update(status="done", finished=now(), outputs=outputs, **_meta(ctx.meta))
            self.log("done", key, cost=rec["cost"])
            self.save()
            return "done"

    # ---------- approvals ----------
    def approve(self, gate: str, *, by: str, note: str) -> dict:
        approved_stage, subject = gate_subject(gate)
        st, f = split_key(approved_stage)
        self.check_format(st, f)
        if not note.strip():
            raise StateError("an approval needs a note saying where the creator approved it")
        needed = [approved_stage] + (["research"] if gate.startswith("script:") else [])
        stale = [k for k in needed if not self.is_fresh(k)]
        if stale:
            raise StateError(f"can't approve {gate}: {', '.join(stale)} not done or changed since it ran")
        files = {f.relative_to(self.dir).as_posix(): sha256_file(f)       # so a changed version can be named
                 for rel in subject for f in files_under(self.dir / rel)}
        a = {"subject": self._hashes(subject), "files": files, "at": now(), "by": by, "note": note}
        self.state["approvals"][gate] = a
        self.log("approved", gate, by=by, note=note)
        self.save()
        return a

    def revoke(self, gate: str, *, reason: str) -> bool:
        gate_subject(gate)
        if self.state["approvals"].pop(gate, None) is None:
            return False
        self.log("revoked", gate, reason=reason)
        self.save()
        return True

    # ---------- reporting ----------
    def phase(self, fmt: str) -> str:
        """The brief's state name for one format, e.g. SCRIPT_APPROVED or QA_IN_PROGRESS."""
        steps = [  # (stage key, name when done, gate, name when approved)
            ("topic", "TOPIC_DISCOVERED", "topic", "TOPIC_APPROVED"),
            ("research", "RESEARCH_READY", None, None),
            (f"script:{fmt}", "SCRIPT_DRAFTED", f"script:{fmt}", "SCRIPT_APPROVED"),
            (f"storyboard:{fmt}", "STORYBOARD_READY", f"storyboard:{fmt}", "STORYBOARD_APPROVED"),
            (f"scenes:{fmt}", "VISUAL_ASSETS_READY", None, None),
            (f"voice:{fmt}", "VOICE_GENERATED", None, None),
            (f"timing:{fmt}", "AUDIO_TIMED", None, None),
            (f"render:{fmt}", "VIDEO_RENDERED", None, None),
            (f"qa:{fmt}", "QA_PASSED", None, None),
            (f"package:{fmt}", "AWAITING_CREATOR_APPROVAL", f"final:{fmt}", "APPROVED"),
            (f"publish:{fmt}", "POSTED", None, None),
            (f"analytics:{fmt}", "ANALYTICS_RECORDED", None, None),
        ]
        phase = "NEW"
        for key, done_name, gate, gate_name in steps:
            r = self.record(key)
            label = key.split(":")[0].upper()
            if r and r["status"] == "running":
                return f"{label}_IN_PROGRESS"
            if r and r["status"] == "failed":
                return f"{label}_FAILED"
            if not self.is_fresh(key):
                return f"{phase} ({label} stale)" if r else phase
            phase = done_name
            if gate:
                if not self.approval_valid(gate):
                    return phase
                phase = gate_name
        return phase

    def costs(self) -> dict:
        """Recorded costs over every run (failed runs spend too), summed per provider and unit.
        Unknown costs are counted, never guessed."""
        totals: dict[str, float] = {}
        unknown = 0
        for h in self.state["history"]:
            if h["event"] not in ("done", "failed"):
                continue
            c = h.get("cost")
            if c is None:
                continue
            for unit, amount in c.items():
                if amount is None:
                    unknown += 1
                else:
                    totals[unit] = totals.get(unit, 0) + amount
        return {"totals": totals, "unknown_entries": unknown}


def _meta(meta: dict) -> dict:
    """Only the fields a stage may report."""
    out = {}
    if "provider" in meta:
        out["provider"] = meta["provider"]
    if "cost" in meta:
        out["cost"] = meta["cost"]
    return out


def find_episode(root: Path, ref: str) -> Episode:
    """An episode by id ('001-slug'), number ('1', '001') or slug."""
    base = Path(root) / "episodes"
    dirs = [d for d in base.iterdir() if d.is_dir() and (d / "episode.json").exists()] if base.exists() else []
    for d in dirs:
        num, _, slug = d.name.partition("-")
        if ref in (d.name, slug) or (ref.isdigit() and int(ref) == int(num)):
            return Episode(d, root)
    raise StateError(f"no episode {ref!r} in {base}")
