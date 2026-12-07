(function (ns) {

/**
 * Flight save persistence module.
 * Uses localStorage immediately and optionally syncs with the Python Flask API (/api/save).
 */
const STORAGE_KEY = 'sky_hooper_saved_flight_v1';

function isValidSavedFlight(candidate) {
  if (!candidate || typeof candidate !== 'object') return false;
  return (
    typeof candidate.altitudeFt === 'number' &&
    typeof candidate.score === 'number' &&
    typeof candidate.missionName === 'string'
  );
}

function normalizeSavedFlight(input = {}) {
  return {
    missionName: typeof input.missionName === 'string' ? input.missionName : 'New York — London Route',
    altitudeFt: Number.isFinite(input.altitudeFt) ? input.altitudeFt : 12000,
    airspeedKnots: Number.isFinite(input.airspeedKnots) ? input.airspeedKnots : 240,
    headingDeg: Number.isFinite(input.headingDeg) ? input.headingDeg : 78,
    distanceNm: Number.isFinite(input.distanceNm) ? input.distanceNm : 140,
    waypointsCleared: Number.isFinite(input.waypointsCleared) ? input.waypointsCleared : 1,
    score: Number.isFinite(input.score) ? input.score : 1200,
    savedAt: typeof input.savedAt === 'string' ? input.savedAt : new Date().toISOString(),
  };
}

function loadSavedFlight() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidSavedFlight(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function persistSavedFlight(flight) {
  const normalized = normalizeSavedFlight(flight);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors cleanly
  }
  syncSaveToBackend(normalized);
  return normalized;
}

function clearSavedFlight() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors cleanly
  }
}

/**
 * Best-effort sync to the Python Flask backend if running; fails silently when static-only.
 */
async function syncSaveToBackend(flight) {
  if (window.location.protocol === 'file:') return;
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 1200);
    await fetch('/api/save', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(flight),
      signal: controller.signal,
    });
    window.clearTimeout(timeout);
  } catch {
    // Static frontend mode without Flask server running
  }
}

async function loadSaveFromBackend() {
  if (window.location.protocol === 'file:') return null;
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 1200);
    const res = await fetch('/api/save', {signal: controller.signal});
    window.clearTimeout(timeout);
    if (!res.ok) return null;
    const payload = await res.json();
    if (payload && payload.saved && isValidSavedFlight(payload.flight)) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload.flight));
      return payload.flight;
    }
    return null;
  } catch {
    return null;
  }
}

ns.save = {
  STORAGE_KEY,
  isValidSavedFlight,
  normalizeSavedFlight,
  loadSavedFlight,
  persistSavedFlight,
  clearSavedFlight,
  syncSaveToBackend,
  loadSaveFromBackend,
};
})((window.SkyHooper = window.SkyHooper || {}));
