import shutil
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parents[1]


@pytest.fixture
def root(tmp_path):
    """A throwaway project folder with copies of the real configs."""
    shutil.copytree(REPO / "config", tmp_path / "config")
    return tmp_path


FILLED_TOPIC = """# Test topic

## The topic
How a bill becomes law.

## Why it matters
It shapes daily life.
"""


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
