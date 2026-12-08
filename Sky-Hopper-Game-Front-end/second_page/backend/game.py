
"""Game state validation and session helpers matching the frontend SavedFlight schema."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any


def _to_number(value: Any, fallback: float) -> float:
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return float(value)
    return float(fallback)


def validate_saved_flight(payload: Any) -> tuple[bool, dict[str, Any] | str]:
    """Validate and normalize an incoming SavedFlight JSON payload."""
    if not isinstance(payload, dict):
        return False, "Request body must be a JSON object."

    altitude = _to_number(payload.get("altitudeFt"), -1)
    score = _to_number(payload.get("score"), -1)
    if altitude < 0 or score < 0:
        return False, "Payload must include valid numeric altitudeFt and score fields."

    mission_name = payload.get("missionName")
    if not isinstance(mission_name, str) or not mission_name.strip():
        mission_name = "New York — London Route"

    saved_at = payload.get("savedAt")
    if not isinstance(saved_at, str) or not saved_at.strip():
        saved_at = datetime.now(timezone.utc).isoformat()

    normalized = {
        "missionName": mission_name.strip(),
        "altitudeFt": int(round(altitude)),
        "airspeedKnots": int(round(_to_number(payload.get("airspeedKnots"), 240))),
        "headingDeg": int(round(_to_number(payload.get("headingDeg"), 78))),
        "distanceNm": round(_to_number(payload.get("distanceNm"), 140), 1),
        "waypointsCleared": int(round(_to_number(payload.get("waypointsCleared"), 1))),
        "score": int(round(score)),
        "savedAt": saved_at,
    }
    return True, normalized


def create_new_session() -> dict[str, Any]:
    """Return initial metadata for a newly started game session."""
    return {
        "sessionMode": "start",
        "missionName": "New York — London Route",
        "startedAt": datetime.now(timezone.utc).isoformat(),
    }


def resume_session(saved_flight: dict[str, Any] | None) -> dict[str, Any]:
    """Return session metadata when continuing an existing flight."""
    return {
        "sessionMode": "continue",
        "flight": saved_flight,
        "resumedAt": datetime.now(timezone.utc).isoformat(),
    }
