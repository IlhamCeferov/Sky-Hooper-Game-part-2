
"""Lightweight local persistence adapter for saved flight progress.

Stores the latest flight snapshot in a local JSON file (`backend/save_state.json`)
until a dedicated database is connected.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

SAVE_FILE_PATH = Path(__file__).resolve().parent / "save_state.json"

_memory_store: dict[str, Any] | None = None


def load_saved_flight() -> dict[str, Any] | None:
    """Load the most recently saved flight snapshot, or None if not saved yet."""
    global _memory_store
    if SAVE_FILE_PATH.exists():
        try:
            with SAVE_FILE_PATH.open("r", encoding="utf-8") as fh:
                data = json.load(fh)
                if isinstance(data, dict):
                    _memory_store = data
                    return data
        except (OSError, json.JSONDecodeError):
            pass
    return _memory_store


def save_flight(flight_data: dict[str, Any]) -> dict[str, Any]:
    """Persist a validated flight snapshot to local JSON storage."""
    global _memory_store
    _memory_store = dict(flight_data)
    try:
        with SAVE_FILE_PATH.open("w", encoding="utf-8") as fh:
            json.dump(_memory_store, fh, indent=2)
    except OSError:
        # Keep in-memory copy if filesystem is read-only
        pass
    return _memory_store


def clear_saved_flight() -> None:
    """Remove any stored flight snapshot."""
    global _memory_store
    _memory_store = None
    if SAVE_FILE_PATH.exists():
        try:
            SAVE_FILE_PATH.unlink()
        except OSError:
            pass
