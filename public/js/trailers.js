// Add each film's MP4 to public/videos using its slug as the filename.
// Browsers autoplay the background muted; viewers can enable sound.
import { translate } from './i18n.js';
const trailerSlugs = [
  'tri-kota-dalnie-strany', 'billi-i-mir-magii', 'dune', 'bumazhnyy-tigr',
  'zhestokaya-noch', 'golodnye-igry', 'drimkvill', 'ayaundar',
  'znakomstvo-s-fakerami', 'noyabr-63', 'vedmin-les', 'astral-inoy-mir'
];
export const TRAILER_PATHS = Object.fromEntries(
  trailerSlugs.map((slug) => [slug, `/videos/${slug}.mp4`])
);

const boundButtons = new WeakSet();

export function attachTrailer(video, soundButton, movieSlug) {
  if (!video || !soundButton) return;
  const source = TRAILER_PATHS[movieSlug];
  if (!source) {
    video.pause(); video.removeAttribute('src'); video.load();
    video.hidden = true; soundButton.hidden = true; video.dataset.activeTrailer = '';
    return;
  }

  if (!boundButtons.has(soundButton)) {
    soundButton.addEventListener('click', () => {
      video.muted = !video.muted;
      video.dataset.soundEnabled = String(!video.muted);
      soundButton.setAttribute('aria-pressed', String(!video.muted));
      soundButton.textContent = translate(video.muted ? 'trailer-sound-on' : 'trailer-sound-off');
      if (video.paused) video.play().catch(() => {});
    });
    boundButtons.add(soundButton);
    const pauseButton = document.createElement('button');
    pauseButton.type = 'button';
    pauseButton.className = soundButton.className;
    pauseButton.textContent = translate('trailer-pause');
    pauseButton.addEventListener('click', () => {
      if (video.paused) {
        video.play().catch(() => {});
        pauseButton.textContent = translate('trailer-pause');
      } else {
        video.pause();
        pauseButton.textContent = translate('trailer-resume');
      }
    });
    soundButton.after(pauseButton);
  }

  if (video.dataset.activeTrailer === source) return;
  video.dataset.activeTrailer = source;
  video.hidden = false; soundButton.hidden = false;
  video.muted = video.dataset.soundEnabled !== 'true';
  soundButton.setAttribute('aria-pressed', 'false'); soundButton.textContent = translate('trailer-sound-on');
  if (!video.muted) {
    soundButton.setAttribute('aria-pressed', 'true');
    soundButton.textContent = translate('trailer-sound-off');
  }
  video.src = source; video.load(); video.play().catch(() => {});
  video.addEventListener('error', () => {
    if (video.dataset.activeTrailer !== source) return;
    video.hidden = true; soundButton.hidden = true;
  }, { once: true });
}
