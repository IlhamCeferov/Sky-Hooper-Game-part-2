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

function showScreen(screenToShow) {
  const screens = [landingScreen, cockpitScreen, gameScreen];

  screens.forEach((screen) => {
    screen.classList.add("is-hidden");
    screen.setAttribute("aria-hidden", "true");
  });

  screenToShow.classList.remove("is-hidden");
  screenToShow.setAttribute("aria-hidden", "false");
}

function enterGame(mode) {
  gameFallbackMode.textContent = `Session mode: ${mode}`;
  gameSessionLabel.textContent = mode;
  showScreen(gameScreen);
}

// Landing page -> Cockpit
enterCockpitButton.addEventListener("click", () => {
  showScreen(cockpitScreen);
});

// Cockpit -> New game
startButton.addEventListener("click", () => {
  enterGame("New Flight");
});

// Cockpit -> Continue
continueButton.addEventListener("click", () => {
  enterGame("Continue (prototype)");
});

// Cockpit -> Landing page
quitButton.addEventListener("click", () => {
  showScreen(landingScreen);
});

// Mobile navigation
mobileStartButton.addEventListener("click", () => {
  enterGame("New Flight");
});

mobileContinueButton.addEventListener("click", () => {
  enterGame("Continue (prototype)");
});

mobileQuitButton.addEventListener("click", () => {
  showScreen(landingScreen);
});

// Game -> Cockpit
returnButton.addEventListener("click", () => {
  showScreen(cockpitScreen);
});

// Start with the landing page
showScreen(landingScreen);
