(function (ns) {

/**
 * Initializes the First / Cover Page (Sky Hooper) and Pilot Guide modal.
 */
function initLandingPage({onEnterCockpit}) {
  const {attachDriftingClouds, soundFx} = ns;
  const pageEl = document.getElementById('screen-first-page');
  const coverImg = document.getElementById('landing-cover-img');
  const fallbackEl = document.getElementById('landing-fallback');
  const cloudsCanvas = document.getElementById('landing-clouds-canvas');
  const guideBtn = document.getElementById('btn-open-flight-guide');
  const enterBtn = document.getElementById('btn-enter-cockpit');

  const flightGuideModal = document.getElementById('modal-flight-guide');
  const closeFlightGuideBtns = [
    document.getElementById('btn-close-flight-guide'),
    document.getElementById('btn-got-it-flight-guide'),
  ].filter(Boolean);

  let isEntering = false;
  let enterTimer = null;

  const cloudController = attachDriftingClouds(cloudsCanvas, {
    mode: 'windshieldOverlay',
    speedMultiplier: 0.9,
  });

  if (coverImg && fallbackEl) {
    coverImg.addEventListener('error', () => {
      coverImg.classList.add('is-hidden');
      fallbackEl.classList.remove('is-hidden');
    });
  }

  function openFlightGuide() {
    soundFx.playHoverTick();
    if (flightGuideModal) {
      flightGuideModal.classList.add('is-open');
      flightGuideModal.setAttribute('aria-hidden', 'false');
    }
  }

  function closeFlightGuide() {
    if (flightGuideModal) {
      flightGuideModal.classList.remove('is-open');
      flightGuideModal.setAttribute('aria-hidden', 'true');
    }
  }

  function handleEnterCockpit() {
    if (isEntering) return;
    isEntering = true;
    pageEl.classList.add('is-entering');
    soundFx.playEngageChime();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    enterTimer = window.setTimeout(
      () => {
        enterTimer = null;
        if (typeof onEnterCockpit === 'function') {
          onEnterCockpit();
        }
      },
      reducedMotion ? 50 : 520,
    );
  }

  if (guideBtn) {
    guideBtn.addEventListener('click', openFlightGuide);
  }

  closeFlightGuideBtns.forEach((btn) => {
    btn.addEventListener('click', closeFlightGuide);
  });

  if (flightGuideModal) {
    flightGuideModal.addEventListener('click', (event) => {
      if (event.target === flightGuideModal) {
        closeFlightGuide();
      }
    });
  }

  if (enterBtn) {
    enterBtn.addEventListener('click', handleEnterCockpit);
  }

  function reset() {
    if (enterTimer !== null) {
      window.clearTimeout(enterTimer);
      enterTimer = null;
    }
    isEntering = false;
    pageEl.classList.remove('is-entering');
  }

  return {
    reset,
    closeFlightGuide,
    isFlightGuideOpen: () => Boolean(flightGuideModal && flightGuideModal.classList.contains('is-open')),
    destroy() {
      cloudController.destroy();
    },
  };
}

ns.initLandingPage = initLandingPage;
})((window.SkyHooper = window.SkyHooper || {}));
