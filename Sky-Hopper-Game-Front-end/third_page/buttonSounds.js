
const soundFx = window.SkyHooper.soundFx;


soundFx.enabled = localStorage.getItem('skyhooperAudio') !== 'off';

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled || button.id === 'sound-toggle') return;

  if (button.dataset.action === 'save-quit') {
    soundFx.playShutdownTone();
  } else if (button.type === 'submit' || button.dataset.action === 'confirm-flight') {
    soundFx.playEngageChime();
  } else {
    soundFx.playHoverTick();
  }
}, true);


const soundToggle = document.getElementById('sound-toggle');

function updateSoundToggle() {
  soundToggle.textContent = soundFx.enabled ? 'Audio On' : 'Audio Off';
}

soundToggle.addEventListener('click', () => {
  soundFx.enabled = !soundFx.enabled;
  localStorage.setItem('skyhooperAudio', soundFx.enabled ? 'on' : 'off');
  updateSoundToggle();
  soundFx.playEngageChime();
});

updateSoundToggle();

const volumeSlider = document.getElementById('sound-volume');
volumeSlider.value = localStorage.getItem('skyhooperVolume') ?? '0.8';
soundFx.setVolume(Number(volumeSlider.value));

volumeSlider.addEventListener('input', () => {
  soundFx.setVolume(Number(volumeSlider.value));
  localStorage.setItem('skyhooperVolume', volumeSlider.value);
});
volumeSlider.addEventListener('change', () => soundFx.playHoverTick());
