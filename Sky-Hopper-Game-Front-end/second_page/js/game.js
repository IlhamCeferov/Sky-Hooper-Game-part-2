(function (ns) {


/**
 * Initializes the teammate's world-map Game Prototype screen and Return to Cockpit handler.
 */
function initGameScreen({onSaveAndReturnToCockpit}) {
  const {soundFx} = ns;
  const gameImg = document.getElementById('game-prototype-img');
  const fallbackEl = document.getElementById('game-fallback');
  const fallbackModeEl = document.getElementById('game-fallback-mode');
  const sessionLabelEl = document.getElementById('game-session-label');
  const returnBtn = document.getElementById('btn-return-cockpit');

  let currentSessionMode = 'start';
  let currentSavedFlight = null;

  if (gameImg && fallbackEl) {
    gameImg.addEventListener('error', () => {
      gameImg.classList.add('is-hidden');
      fallbackEl.classList.remove('is-hidden');
    });
  }

  function configureSession({sessionMode, savedFlight}) {
    currentSessionMode = sessionMode === 'continue' ? 'continue' : 'start';
    currentSavedFlight = savedFlight || null;

    if (sessionLabelEl) {
      sessionLabelEl.textContent =
        currentSessionMode === 'continue' ? 'Resumed session' : 'New session';
    }
    if (fallbackModeEl) {
      fallbackModeEl.textContent =
        currentSessionMode === 'continue'
          ? 'Session mode: Resumed Flight'
          : 'Session mode: New Flight';
    }
  }

  if (returnBtn) {
    returnBtn.addEventListener('click', () => {
      soundFx.playHoverTick();
      if (typeof onSaveAndReturnToCockpit === 'function') {
        onSaveAndReturnToCockpit({
          missionName: 'New York — London Route',
          altitudeFt: currentSavedFlight?.altitudeFt ?? 12000,
          airspeedKnots: currentSavedFlight?.airspeedKnots ?? 240,
          headingDeg: 78,
          distanceNm: currentSavedFlight?.distanceNm ?? 140,
          waypointsCleared: (currentSavedFlight?.waypointsCleared ?? 0) + 1,
          score: currentSavedFlight?.score ?? 1200,
          savedAt: new Date().toISOString(),
        });
      }
    });
  }

  return {
    configureSession,
  };
}

ns.initGameScreen = initGameScreen;
})((window.SkyHooper = window.SkyHooper || {}));
