const intro = document.querySelector(".intro");

if (new URLSearchParams(window.location.search).get("quit") === "1") {
    intro.querySelector(".subtitle").textContent = "Game closed — you can close this tab.";
    document.querySelector(".airplane").hidden = true;
} else {
    setTimeout(() => {
        intro.classList.add("fade-out");
        setTimeout(() => {
            window.location.assign("/second_page/");
        }, 500);
    }, 5500);
}