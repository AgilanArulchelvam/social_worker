import json

import pytest

from sw import config as cfg
from tests.conftest import REPO


@pytest.mark.parametrize("name", cfg.CONFIGS)
def test_repo_configs_are_valid(name):
    cfg.load(REPO, name)


def test_voice_config_forbids_regenerating_on_failure(root):
    p = root / "config" / "voice.json"
    data = json.loads(p.read_text(encoding="utf-8"))
    data["regenerate_on_failure"] = True
    p.write_text(json.dumps(data), encoding="utf-8")
    with pytest.raises(cfg.ConfigError, match="regenerate_on_failure"):
        cfg.load(root, "voice")


def test_bad_platform_value_is_reported_with_its_place(root):
    p = root / "config" / "platforms.json"
    data = json.loads(p.read_text(encoding="utf-8"))
    data["formats"]["reel"]["fps"] = 29
    p.write_text(json.dumps(data), encoding="utf-8")
    with pytest.raises(cfg.ConfigError, match="formats/reel/fps"):
        cfg.load(root, "platforms")


def test_config_hash_ignores_comment_keys(root):
    p = root / "config" / "visual_style.json"
    h = cfg.config_hash(root, "visual_style")
    data = json.loads(p.read_text(encoding="utf-8"))
    data["_about"] = "reworded comment"
    p.write_text(json.dumps(data), encoding="utf-8")
    assert cfg.config_hash(root, "visual_style") == h
    data["colours"]["ink"] = "#000000"
    p.write_text(json.dumps(data), encoding="utf-8")
    assert cfg.config_hash(root, "visual_style") != h
