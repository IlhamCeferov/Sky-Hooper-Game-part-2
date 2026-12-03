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
   3. SCREEN NAVIGATION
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
   4. GAME NAVIGATION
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


// Landing page -> Cockpit
enterCockpitButton?.addEventListener("click", () => {
  showScreen(cockpitScreen);
});


// Cockpit -> New game
startButton?.addEventListener("click", () => {
  enterGame("New Flight");
});


// Cockpit -> Continue
continueButton?.addEventListener("click", () => {
  enterGame("Continue (prototype)");
});


// Cockpit -> Landing page
quitButton?.addEventListener("click", () => {
  showScreen(landingScreen);
});


// Mobile navigation
mobileStartButton?.addEventListener("click", () => {
  enterGame("New Flight");
});

mobileContinueButton?.addEventListener("click", () => {
  enterGame("Continue (prototype)");
});

mobileQuitButton?.addEventListener("click", () => {
  showScreen(landingScreen);
});


// Game -> Cockpit
returnButton?.addEventListener("click", () => {
  showScreen(cockpitScreen);
});


/* =========================================
   5. GUIDE MODAL FUNCTIONS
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
   6. FLIGHT GUIDE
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
   7. STARTER GUIDE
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
   8. KEYBOARD INTERACTIONS
========================================= */

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeGuide(flightGuideModal);
    closeGuide(starterGuideModal);
  }
});


/* =========================================
   9. INITIAL STATE
========================================= */

// Close guides when the page loads
closeGuide(flightGuideModal);
closeGuide(starterGuideModal);

// Show the landing page first
showScreen(landingScreen);
