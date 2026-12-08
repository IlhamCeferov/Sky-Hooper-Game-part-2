(function (ns) {


const STAGE_WIDTH = 1376;
const STAGE_HEIGHT = 768;

/**
 * Initializes the interactive aircraft cockpit dashboard menu.
 */
function initCockpitMenu({
  onStartNewGame,
  onContinueGame,
  onQuitToFirstPage,
  onToggleAudio,
  onOpenStarterGuide,
}) {
  const {attachDriftingClouds, soundFx} = ns;
  const pageEl = document.getElementById('screen-cockpit-menu');
  const stageEl = document.getElementById('cockpit-stage');
  const skyImg = document.getElementById('cockpit-sky-img');
  const backdropImg = document.getElementById('cockpit-backdrop-img');
  const backdropFallback = document.getElementById('cockpit-backdrop-fallback');
  const svgOverlay = document.getElementById('cockpit-stage-svg');
  const cloudsCanvas = document.getElementById('cockpit-clouds-canvas');
  const veilEl = document.getElementById('cockpit-veil');

  const audioBtn = document.getElementById('btn-toggle-audio');
  const audioIconOn = document.getElementById('icon-audio-on');
  const audioIconOff = document.getElementById('icon-audio-off');
  const audioLabel = document.getElementById('label-audio-status');
  const starterGuideBtn = document.getElementById('btn-open-starter-guide');

  const startBtn = document.getElementById('btn-cockpit-start');
  const continueBtn = document.getElementById('btn-cockpit-continue');
  const quitBtn = document.getElementById('btn-cockpit-quit');

  const mobileNavEl = document.getElementById('cockpit-mobile-nav');
  const mobileStartBtn = document.getElementById('btn-mobile-start');
  const mobileContinueBtn = document.getElementById('btn-mobile-continue');
  const mobileQuitBtn = document.getElementById('btn-mobile-quit');

  const leftRecess = document.getElementById('cockpit-left-recess');
  const leftYoke = document.getElementById('cockpit-left-yoke');
  const centerRecess = document.getElementById('cockpit-center-recess');
  const centerThrottles = document.getElementById('cockpit-center-throttles');
  const rightRecess = document.getElementById('cockpit-right-recess');
  const rightYoke = document.getElementById('cockpit-right-yoke');

  const startGaugeGlow = document.getElementById('gauge-glow-start');
  const quitGaugeGlow = document.getElementById('gauge-glow-quit');

  let viewport = {width: window.innerWidth, height: window.innerHeight};
  let parallax = {x: 0, y: 0};
  let engagedControl = null;
  let transitionPhase = 'idle'; // 'idle' | 'launching' | 'exiting'
  let actionTimer = null;
  let launchTimer = null;

  const cloudController = attachDriftingClouds(cloudsCanvas, {
    mode: 'cockpitWindow',
    speedMultiplier: 1.15,
  });

  if (skyImg && backdropFallback) {
    skyImg.addEventListener('error', () => {
      skyImg.classList.add('is-hidden');
      backdropFallback.classList.remove('is-hidden');
    });
  }

  if (backdropImg && backdropFallback) {
    backdropImg.addEventListener('error', () => {
      backdropImg.classList.add('is-hidden');
      backdropFallback.classList.remove('is-hidden');
      if (svgOverlay) {
        // Hide image-clipped SVG yokes if base image failed to load
        [leftRecess, leftYoke, centerRecess, centerThrottles, rightRecess, rightYoke].forEach((el) => {
          if (el) el.classList.add('is-hidden');
        });
      }
    });
  }

  function applyStageTransform() {
    if (!stageEl) return;

    const aspect = viewport.width / Math.max(1, viewport.height);
    const isCompactPortrait = aspect < 1.22;

    if (mobileNavEl) {
      mobileNavEl.classList.toggle('is-hidden', !isCompactPortrait);
    }

    const coverScale = Math.max(viewport.width / STAGE_WIDTH, viewport.height / STAGE_HEIGHT);
    const maxHeightSafeScale = (viewport.height / STAGE_HEIGHT) * 1.03;
    const stageScale = isCompactPortrait
      ? viewport.width / STAGE_WIDTH
      : Math.min(coverScale, maxHeightSafeScale);

    const isLaunching = transitionPhase === 'launching';
    const isExiting = transitionPhase === 'exiting';
    const isTransitioning = isLaunching || isExiting;

    const launchBankDeg = isLaunching ? (engagedControl === 'start' ? -2.2 : 0) : isExiting ? 2.4 : 0;
    const launchScaleBoost = isLaunching ? 1.24 : isExiting ? 0.92 : 1;
    const launchLiftY = isLaunching ? 28 : isExiting ? 14 : 0;

    const tx = isCompactPortrait ? 0 : parallax.x;
    const ty = (isCompactPortrait ? 0 : parallax.y) + launchLiftY;

    stageEl.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${stageScale * launchScaleBoost}) rotate(${launchBankDeg}deg)`;
    stageEl.style.opacity = isTransitioning ? '0' : '1';
  }

  function handleResize() {
    viewport = {width: window.innerWidth, height: window.innerHeight};
    applyStageTransform();
  }

  window.addEventListener('resize', handleResize);
  applyStageTransform();

  if (pageEl) {
    pageEl.addEventListener('pointermove', (event) => {
      if (engagedControl || transitionPhase !== 'idle') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const nx = (event.clientX / Math.max(1, viewport.width) - 0.5) * 2;
      const ny = (event.clientY / Math.max(1, viewport.height) - 0.5) * 2;
      parallax = {x: -nx * 7, y: -ny * 4};
      applyStageTransform();
    });

    pageEl.addEventListener('pointerleave', () => {
      parallax = {x: 0, y: 0};
      applyStageTransform();
    });
  }

  function updateGaugeGlow(control, active) {
    if (control === 'start' && startGaugeGlow) {
      startGaugeGlow.classList.toggle('is-active', active || engagedControl === 'start');
    }
    if (control === 'quit' && quitGaugeGlow) {
      quitGaugeGlow.classList.toggle('is-active', active || engagedControl === 'quit');
    }
  }

  function bindHoverSound(button, control) {
    if (!button) return;
    button.addEventListener('mouseenter', () => {
      if (engagedControl) return;
      soundFx.playHoverTick();
      updateGaugeGlow(control, true);
    });
    button.addEventListener('mouseleave', () => {
      updateGaugeGlow(control, false);
    });
    button.addEventListener('focus', () => {
      if (engagedControl) return;
      soundFx.playHoverTick();
      updateGaugeGlow(control, true);
    });
    button.addEventListener('blur', () => {
      updateGaugeGlow(control, false);
    });
  }

  bindHoverSound(startBtn, 'start');
  bindHoverSound(continueBtn, 'continue');
  bindHoverSound(quitBtn, 'quit');

  function applyEngagedVisuals(control) {
    const isStart = control === 'start';
    const isContinue = control === 'continue';
    const isQuit = control === 'quit';

    if (leftRecess) leftRecess.classList.toggle('is-visible', isStart);
    if (leftYoke) leftYoke.classList.toggle('is-engaged', isStart);
    if (startBtn) startBtn.classList.toggle('is-engaged', isStart);

    if (centerRecess) centerRecess.classList.toggle('is-visible', isContinue);
    if (centerThrottles) centerThrottles.classList.toggle('is-engaged', isContinue);
    if (continueBtn) continueBtn.classList.toggle('is-engaged', isContinue);

    if (rightRecess) rightRecess.classList.toggle('is-visible', isQuit);
    if (rightYoke) rightYoke.classList.toggle('is-engaged', isQuit);
    if (quitBtn) quitBtn.classList.toggle('is-engaged', isQuit);

    updateGaugeGlow('start', isStart);
    updateGaugeGlow('quit', isQuit);
  }

  function triggerControlAction(control, callback) {
    if (engagedControl) return;
    engagedControl = control;
    applyEngagedVisuals(control);

    if (control === 'quit') {
      soundFx.playShutdownTone();
    } else {
      soundFx.playEngageChime();
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      actionTimer = window.setTimeout(() => {
        actionTimer = null;
        reset();
        callback();
      }, 60);
      return;
    }

    launchTimer = window.setTimeout(() => {
      launchTimer = null;
      transitionPhase = control === 'quit' ? 'exiting' : 'launching';
      if (pageEl) pageEl.classList.add('is-transitioning');
      if (veilEl) {
        veilEl.classList.toggle('is-launching', transitionPhase === 'launching');
        veilEl.classList.toggle('is-exiting', transitionPhase === 'exiting');
      }
      cloudController.setSpeedMultiplier(transitionPhase === 'launching' ? 6.5 : 1.15);
      applyStageTransform();
    }, 340);

    actionTimer = window.setTimeout(() => {
      actionTimer = null;
      callback();
    }, 840);
  }

  if (startBtn) startBtn.addEventListener('click', () => triggerControlAction('start', onStartNewGame));
  if (continueBtn) continueBtn.addEventListener('click', () => triggerControlAction('continue', onContinueGame));
  if (quitBtn) quitBtn.addEventListener('click', () => triggerControlAction('quit', onQuitToFirstPage));

  if (mobileStartBtn) mobileStartBtn.addEventListener('click', () => triggerControlAction('start', onStartNewGame));
  if (mobileContinueBtn) mobileContinueBtn.addEventListener('click', () => triggerControlAction('continue', onContinueGame));
  if (mobileQuitBtn) mobileQuitBtn.addEventListener('click', () => triggerControlAction('quit', onQuitToFirstPage));

  if (audioBtn) {
    audioBtn.addEventListener('click', () => {
      if (typeof onToggleAudio === 'function') {
        onToggleAudio();
      }
    });
  }

  if (starterGuideBtn) {
    starterGuideBtn.addEventListener('click', () => {
      if (typeof onOpenStarterGuide === 'function') {
        onOpenStarterGuide();
      }
    });
  }

  function setAudioUI(enabled) {
    if (audioBtn) {
      audioBtn.setAttribute('aria-label', enabled ? 'Mute cockpit audio' : 'Enable cockpit audio');
    }
    if (audioIconOn) audioIconOn.classList.toggle('is-hidden', !enabled);
    if (audioIconOff) audioIconOff.classList.toggle('is-hidden', enabled);
    if (audioLabel) audioLabel.textContent = enabled ? 'Audio On' : 'Audio Off';
  }

  function updateSavedFlight(savedFlight) {
    if (continueBtn) {
      continueBtn.setAttribute(
        'aria-label',
        savedFlight
          ? `Continue saved flight at ${savedFlight.altitudeFt} feet`
          : 'Continue flight',
      );
    }
    if (mobileContinueBtn) {
      mobileContinueBtn.textContent = savedFlight
        ? `Continue (${savedFlight.waypointsCleared} Waypoints)`
        : 'Continue';
    }
  }

  function reset() {
    if (actionTimer !== null) {
      window.clearTimeout(actionTimer);
      actionTimer = null;
    }
    if (launchTimer !== null) {
      window.clearTimeout(launchTimer);
      launchTimer = null;
    }
    engagedControl = null;
    transitionPhase = 'idle';
    parallax = {x: 0, y: 0};
    if (pageEl) pageEl.classList.remove('is-transitioning');
    if (veilEl) veilEl.classList.remove('is-launching', 'is-exiting');
    cloudController.setSpeedMultiplier(1.15);
    cloudController.refresh();
    applyEngagedVisuals(null);
    applyStageTransform();
  }

  return {
    reset,
    setAudioUI,
    updateSavedFlight,
    destroy() {
      window.removeEventListener('resize', handleResize);
      cloudController.destroy();
    },
  };
}

ns.initCockpitMenu = initCockpitMenu;
})((window.SkyHooper = window.SkyHooper || {}));
