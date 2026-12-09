const intro = document.querySelector(".intro");
const skipButton = document.querySelector(".skip-button");
const progressBar = document.querySelector("#progress");
const loadingText = document.querySelector("#loading-text");

let progress = 0;

function openGame() {
    intro.classList.add("fade-out");
    setTimeout(() => {
        window.location.assign("/second_page/");
    }, 500);
}

if (new URLSearchParams(window.location.search).get("quit") === "1") {
    intro.querySelector(".subtitle").textContent = "Game closed — you can close this tab.";
    document.querySelector(".airplane").hidden = true;
    skipButton.hidden = true;
} else {
    const progressTimer = setInterval(() => {
    progress += 2;

    progressBar.style.width = progress + "%";
    loadingText.textContent = "Preparing for takeoff... " + progress + "%";

    if (progress >= 100) {
        clearInterval(progressTimer);
    }
}, 110);

    const timer = setTimeout(openGame, 5500);
    skipButton.addEventListener("click", () => {
        clearTimeout(timer);
        openGame();
    });
}