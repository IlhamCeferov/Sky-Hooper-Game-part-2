
/* =========================================
   1. SCREEN ELEMENTS
========================================= */

const landingScreen = document.getElementById("screen-first-page");
const cockpitScreen = document.getElementById("screen-cockpit-menu");
const gameScreen = document.getElementById("screen-game-prototype");

const enterCockpitButton = document.getElementById("btn-enter-cockpit");

const startButton = document.getElementById("btn-cockpit-start");
const continueButton = document.getElementById("btn-cockpit-continue");
const quitButton = document.getElementById("btn-cockpit-quit");

const mobileStartButton = document.getElementById("btn-mobile-start");
const mobileContinueButton = document.getElementById("btn-mobile-continue");
const mobileQuitButton = document.getElementById("btn-mobile-quit");

const returnButton = document.getElementById("btn-return-cockpit");

const gameFallbackMode = document.getElementById("game-fallback-mode");
const gameSessionLabel = document.getElementById("game-session-label");


/* =========================================
   2. GUIDE ELEMENTS
========================================= */

const flightGuideModal = document.getElementById("modal-flight-guide");
const starterGuideModal = document.getElementById("modal-starter-guide");

const openFlightGuideButton = document.getElementById("btn-open-flight-guide");
const closeFlightGuideButton = document.getElementById("btn-close-flight-guide");
const gotItFlightGuideButton = document.getElementById("btn-got-it-flight-guide");

const openStarterGuideButton = document.getElementById("btn-open-starter-guide");
const closeStarterGuideButton = document.getElementById("btn-close-starter-guide");
const backToCockpitGuideButton = document.getElementById("btn-back-to-cockpit-guide");


/* =========================================
   3. AUDIO ELEMENTS
========================================= */

const audioToggleButton = document.getElementById("btn-toggle-audio");
const audioOnIcon = document.getElementById("icon-audio-on");
const audioOffIcon = document.getElementById("icon-audio-off");
const audioStatusLabel = document.getElementById("label-audio-status");

const AUDIO_STORAGE_KEY = "skyHooperAudioEnabled";

function loadAudioPreference() {
  try {
    const savedPreference = localStorage.getItem(AUDIO_STORAGE_KEY);

    if (savedPreference === "false") return false;
    if (savedPreference === "true") return true;
  } catch (error) {
    console.warn("Could not load audio preference:", error);
  }

  return true;
}

let audioEnabled = loadAudioPreference();


/* =========================================
   4. SCREEN NAVIGATION
========================================= */

function showScreen(screenToShow) {
  const screens = [
    landingScreen,
    cockpitScreen,
    gameScreen
  ];

  screens.forEach((screen) => {
    if (!screen) return;

    screen.classList.add("is-hidden");
    screen.setAttribute("aria-hidden", "true");
  });

  if (!screenToShow) return;

  screenToShow.classList.remove("is-hidden");
  screenToShow.setAttribute("aria-hidden", "false");
}


/* =========================================
   5. GAME NAVIGATION
========================================= */

function enterGame(mode) {
  if (gameFallbackMode) {
    gameFallbackMode.textContent = `Session mode: ${mode}`;
  }

  if (gameSessionLabel) {
    gameSessionLabel.textContent = mode;
  }

  showScreen(gameScreen);
}

enterCockpitButton?.addEventListener("click", () => {
  showScreen(cockpitScreen);
});

startButton?.addEventListener("click", () => {
  enterGame("New Flight");
});

continueButton?.addEventListener("click", () => {
  enterGame("Continue (prototype)");
});

quitButton?.addEventListener("click", () => {
  showScreen(landingScreen);
});

mobileStartButton?.addEventListener("click", () => {
  enterGame("New Flight");
});

mobileContinueButton?.addEventListener("click", () => {
  enterGame("Continue (prototype)");
});

mobileQuitButton?.addEventListener("click", () => {
  showScreen(landingScreen);
});

returnButton?.addEventListener("click", () => {
  showScreen(cockpitScreen);
});


/* =========================================
   6. GUIDE MODAL FUNCTIONS
========================================= */

function openGuide(modal) {
  if (!modal) return;

  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
}

function closeGuide(modal) {
  if (!modal) return;

  modal.hidden = true;
  modal.setAttribute("aria-hidden", "true");
}


/* =========================================
   7. FLIGHT GUIDE
========================================= */

openFlightGuideButton?.addEventListener("click", () => {
  openGuide(flightGuideModal);
});

closeFlightGuideButton?.addEventListener("click", () => {
  closeGuide(flightGuideModal);
});

gotItFlightGuideButton?.addEventListener("click", () => {
  closeGuide(flightGuideModal);
});


/* =========================================
   8. STARTER GUIDE
========================================= */

openStarterGuideButton?.addEventListener("click", () => {
  openGuide(starterGuideModal);
});

closeStarterGuideButton?.addEventListener("click", () => {
  closeGuide(starterGuideModal);
});

backToCockpitGuideButton?.addEventListener("click", () => {
  closeGuide(starterGuideModal);
});


/* =========================================
   9. CLOSE MODALS BY CLICKING BACKGROUND
========================================= */

[flightGuideModal, starterGuideModal].forEach((modal) => {
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeGuide(modal);
    }
  });
});


/* =========================================
   10. AUDIO INTERFACE
========================================= */

function updateAudioInterface() {
  if (audioToggleButton) {
    audioToggleButton.setAttribute("aria-pressed", String(audioEnabled));

    audioToggleButton.setAttribute(
      "aria-label",
      audioEnabled ? "Turn audio off" : "Turn audio on"
    );
  }

  audioOnIcon?.classList.toggle("is-hidden", !audioEnabled);
  audioOffIcon?.classList.toggle("is-hidden", audioEnabled);

  if (audioStatusLabel) {
    audioStatusLabel.textContent = audioEnabled ? "Audio On" : "Audio Off";
  }
}

function saveAudioPreference() {
  try {
    localStorage.setItem(AUDIO_STORAGE_KEY, String(audioEnabled));
  } catch (error) {
    console.warn("Could not save audio preference:", error);
  }
}

audioToggleButton?.addEventListener("click", () => {
  audioEnabled = !audioEnabled;

  updateAudioInterface();
  saveAudioPreference();
});


/* =========================================
   11. KEYBOARD INTERACTIONS
========================================= */

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeGuide(flightGuideModal);
    closeGuide(starterGuideModal);
  }
});


/* =========================================
   12. INITIAL STATE
========================================= */

closeGuide(flightGuideModal);
closeGuide(starterGuideModal);

updateAudioInterface();

showScreen(landingScreen);
