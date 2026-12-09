const music = new Audio('/third_page/tausta.mp3');
music.loop = true;
music.volume = soundFx.volume;


document.getElementById('sound-volume').addEventListener('input', () => {
  music.volume = soundFx.volume;
});

function syncMusic() {
  if (soundFx.enabled) {
    music.play().catch(() => {});
  } else {
    music.pause();
  }
}

document.addEventListener('click', syncMusic);
syncMusic();


music.addEventListener('error', () => {
  soundToggle.textContent = 'Musiikki ei lataudu';
});
