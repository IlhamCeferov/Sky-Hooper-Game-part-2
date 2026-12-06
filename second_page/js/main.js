
import {initCockpitMenu} from './cockpit.js';
import {initGameScreen} from './game.js';
import {initLandingPage} from './landing.js';
import {createNavigator} from './navigation.js';
import {loadSaveFromBackend, loadSavedFlight, persistSavedFlight} from './save.js';
import {soundFx} from './sound.js';

/**
 * Coordinates global application state, modals, audio, saves, and screen navigation.
 */
export function createApp() {
  const state = {
    savedFlight: loadSavedFlight(),
    sessionMode: 'start',
    audioEnabled: false,
  };

  const starterModal = document.getElementById('modal-starter-guide');
  const starterCloseBtns = [
    document.getElementById('btn-close-starter-guide'),
    document.getElementById('btn-back-to-cockpit-guide'),
  ].filter(Boolean);
  const copyButtons = document.querySelectorAll('[data-copy-target]');

  let landingController;
  let cockpitController;
  let gameController;

  const navigator = createNavigator({
    screens: {
      FIRST_PAGE: document.getElementById('screen-first-page'),
      TITLE_MENU: document.getElementById('screen-cockpit-menu'),
      PLAYING: document.getElementById('screen-game-prototype'),
    },
    onScreenEnter(screenName) {
      if (screenName === 'FIRST_PAGE' && landingController) {
        landingController.reset();
      } else if (screenName === 'TITLE_MENU' && cockpitController) {
        cockpitController.reset();
        cockpitController.updateSavedFlight(state.savedFlight);
      }
    },
  });

  function openStarterGuide() {
    if (!starterModal) return;
    starterModal.classList.add('is-open');
    starterModal.setAttribute('aria-hidden', 'false');
  }

  function closeStarterGuide() {
    if (!starterModal) return;
    starterModal.classList.remove('is-open');
    starterModal.setAttribute('aria-hidden', 'true');
  }

  starterCloseBtns.forEach((btn) => {
    btn.addEventListener('click', closeStarterGuide);
  });

  if (starterModal) {
    starterModal.addEventListener('click', (event) => {
      if (event.target === starterModal) {
        closeStarterGuide();
      }
    });
  }

  copyButtons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetId = btn.getAttribute('data-copy-target');
      const sourceEl = targetId ? document.getElementById(targetId) : null;
      if (!sourceEl) return;

      try {
        await window.navigator.clipboard.writeText(sourceEl.textContent || '');
        const label = btn.querySelector('.copy-label');
        if (label) {
          const original = label.textContent;
          label.textContent = 'Copied';
          window.setTimeout(() => {
            label.textContent = original || 'Copy';
          }, 1800);
        }
      } catch {
        // Ignore clipboard permissions error cleanly
      }
    });
  });

  landingController = initLandingPage({
    onEnterCockpit() {
      navigator.navigateTo('TITLE_MENU');
    },
  });

  gameController = initGameScreen({
    onSaveAndReturnToCockpit(snapshot) {
      state.savedFlight = persistSavedFlight(snapshot);
      navigator.navigateTo('TITLE_MENU');
    },
  });

  cockpitController = initCockpitMenu({
    onStartNewGame() {
      state.sessionMode = 'start';
      gameController.configureSession({
        sessionMode: 'start',
        savedFlight: null,
      });
      navigator.navigateTo('PLAYING');
    },
    onContinueGame() {
      const latest = loadSavedFlight();
      state.savedFlight = latest;
      state.sessionMode = 'continue';
      gameController.configureSession({
        sessionMode: 'continue',
        savedFlight: latest,
      });
      navigator.navigateTo('PLAYING');
    },
    onQuitToFirstPage() {
      navigator.navigateTo('FIRST_PAGE');
    },
    onToggleAudio() {
      state.audioEnabled = soundFx.setEnabled(!state.audioEnabled);
      cockpitController.setAudioUI(state.audioEnabled);
    },
    onOpenStarterGuide: openStarterGuide,
  });

  cockpitController.setAudioUI(state.audioEnabled);
  cockpitController.updateSavedFlight(state.savedFlight);

  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (starterModal && starterModal.classList.contains('is-open')) {
      closeStarterGuide();
    } else if (landingController && landingController.isFlightGuideOpen()) {
      landingController.closeFlightGuide();
    } else if (navigator.getCurrentScreen() === 'PLAYING') {
      navigator.navigateTo('TITLE_MENU');
    }
  });

  // Sync any saved flight from Flask backend if running
  loadSaveFromBackend().then((backendFlight) => {
    if (backendFlight) {
      state.savedFlight = backendFlight;
      cockpitController.updateSavedFlight(backendFlight);
    }
  });

  navigator.showImmediate('FIRST_PAGE');
}
