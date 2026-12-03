"""Loading and validating config/*.json against sw/schemas/."""
from __future__ import annotations

import os
from pathlib import Path

import jsonschema

from .jsonio import hash_obj, read_json

PACKAGE = Path(__file__).resolve().parent
SCHEMAS = PACKAGE / "schemas"
CONFIGS = ("account", "voice", "platforms", "production", "visual_style")


def default_root() -> Path:
    """The project folder: $SW_ROOT if set (tests), else the folder above this package."""
    return Path(os.environ.get("SW_ROOT") or PACKAGE.parent).resolve()


class ConfigError(Exception):
    pass


def schema(name: str) -> dict:
    return read_json(SCHEMAS / f"{name}.schema.json")


def validate(name: str, data) -> None:
    """Raise ConfigError with a readable message if data doesn't match the named schema."""
    try:
        jsonschema.validate(data, schema(name))
    except jsonschema.ValidationError as e:
        where = "/".join(str(p) for p in e.absolute_path) or "(top level)"
        raise ConfigError(f"{name}: {where}: {e.message}") from None


def load(root: Path, name: str) -> dict:
    if name not in CONFIGS:
        raise ConfigError(f"unknown config {name!r}")
    path = Path(root) / "config" / f"{name}.json"
    if not path.exists():
        raise ConfigError(f"missing {path}")
    data = read_json(path)
    validate(name, data)
    return data


def config_hash(root: Path, name: str) -> str:
    """Hash of a config's content, ignoring comment keys that start with '_'."""
    data = load(root, name)
    return hash_obj({k: v for k, v in data.items() if not k.startswith("_")})
