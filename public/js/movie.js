import { api, almatyParts, formatAlmatyDate, formatDateOnly, formatShowTime, formatTenge } from './api.js';
import { filmArt } from './ui.js';
import { translate } from './i18n.js';
import { attachTrailer } from './trailers.js';

const root = document.getElementById('movie-content');
const slug = new URLSearchParams(location.search).get('slug');
let currentData = null;
let selectedDate = '';

function node(tag, className = '', text = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function scheduleSection(screenings) {
  const section = node('section', 'movie-schedule container');
  const heading = node('div', 'section__heading section__heading--inline');
  const headingCopy = node('div');
  headingCopy.append(node('p', 'eyebrow eyebrow--dark', translate('choose-time')), node('h2', '', translate('schedule-title')));
  const dateChips = node('div', 'date-chips');
  const dates = [...new Set(screenings.map((item) => almatyParts(item.startsAt).date))];
  selectedDate = dates.includes(selectedDate) ? selectedDate : dates[0];
  dates.forEach((date) => {
    const item = screenings.find((show) => almatyParts(show.startsAt).date === date);
    const button = node('button', `date-chip ${date === selectedDate ? 'is-active' : ''}`);
    button.type = 'button'; button.dataset.date = date;
    button.append(node('span', 'date-chip__day', formatAlmatyDate(item.startsAt, { weekday: 'short' })),
      node('strong', '', formatAlmatyDate(item.startsAt, { day: 'numeric', month: 'short' })));
    button.addEventListener('click', () => { selectedDate = date; renderShows(screenings, section.querySelector('.show-list')); dateChips.querySelectorAll('.date-chip').forEach((chip) => chip.classList.toggle('is-active', chip.dataset.date === date)); });
    dateChips.append(button);
  });
  heading.append(headingCopy, dateChips);
  const shows = node('div', 'show-list');
  section.append(heading, shows);
  renderShows(screenings, shows);
  return section;
}

function renderShows(screenings, target) {
  target.replaceChildren();
  const filtered = screenings.filter((show) => almatyParts(show.startsAt).date === selectedDate);
  const grouped = new Map();
  filtered.forEach((show) => {
    if (!grouped.has(show.cinemaId)) grouped.set(show.cinemaId, []);
    grouped.get(show.cinemaId).push(show);
  });
  if (!grouped.size) {
    target.append(node('p', 'empty-state', translate('date-no-shows')));
    return;
  }
  for (const showsAtCinema of grouped.values()) {
    const first = showsAtCinema[0];
    const card = node('article', 'show-card');
    const meta = node('div', 'show-card__cinema');
    meta.append(node('span', 'show-card__pin', 'CX'), node('div', '', ''));
    const title = node('h3', '', first.cinemaName);
    const address = node('p', '', `${first.cityName} · ${first.address}`);
    meta.lastChild.append(title, address);
    const format = node('span', 'show-card__format', `${first.screenFormat} · ${first.hallName}`);
    const times = node('div', 'show-card__times');
    showsAtCinema.forEach((show) => {
      const link = node('a', 'showtime-pill');
      link.href = `/seats.html?screening=${show.id}`;
      link.append(node('strong', '', formatShowTime(show.startsAt)), node('span', '', formatTenge(show.basePriceTenge)));
      if (show.isRepeat) link.append(node('small', 'showtime-pill__note', translate('repeat-show')));
      times.append(link);
    });
    card.append(meta, format, times); target.append(card);
  }
}

function render(data) {
  currentData = data;
  const { movie, screenings } = data;
  document.title = `${movie.title} — CinemaX`;
  root.replaceChildren();
  const banner = node('section', 'movie-hero');
  const artWrap = node('div', 'movie-hero__art');
  artWrap.append(filmArt(movie.posterTheme, movie.title, movie.slug));
  const trailer = node('video', 'movie-hero__video');
  trailer.autoplay = true; trailer.muted = true; trailer.loop = true; trailer.playsInline = true; trailer.preload = 'metadata';
  const copy = node('div', 'movie-hero__copy container');
  copy.append(node('a', 'back-link back-link--light', translate('back-home')));
  copy.lastChild.href = '/';
  copy.append(node('div', 'movie-tags'));
  copy.querySelector('.movie-tags').append(node('span', 'movie-tag', movie.genre), node('span', 'movie-tag movie-tag--age', `${movie.ageRating}+`));
  copy.append(node('h1', '', movie.title), node('p', 'movie-hero__meta', `${formatDateOnly(movie.releaseDate)} · ${movie.durationMin} ${translate('minute-short')}`));
  const action = node('a', 'button button--primary', screenings.length ? translate('choose-showtime') : translate('showtimes-soon'));
  action.href = screenings.length ? '#schedule' : '/';
  const audioToggle = node('button', 'video-audio-toggle movie-hero__sound', translate('trailer-sound-on'));
  audioToggle.type = 'button'; audioToggle.hidden = true;
  copy.append(action, audioToggle);
  artWrap.append(trailer);
  attachTrailer(trailer, audioToggle, movie.slug);
  banner.append(artWrap, copy);

  const facts = node('section', 'movie-facts container');
  facts.append(node('div', 'movie-facts__label', translate('about-film')), node('p', 'movie-facts__synopsis', movie.synopsis));
  const details = node('div', 'movie-facts__details');
  [[translate('genre-detail'), movie.genre], [translate('age-detail'), `${movie.ageRating}+`], [translate('duration-detail'), `${movie.durationMin} ${translate('minute-short')}`], [translate('premiere-detail'), formatDateOnly(movie.releaseDate)]]
    .forEach(([label, value]) => { const item = node('div', 'movie-facts__detail'); item.append(node('span', '', label), node('strong', '', value)); details.append(item); });
  facts.append(details);
  root.append(banner, facts);
  if (screenings.length) {
    const schedule = scheduleSection(screenings);
    schedule.id = 'schedule'; root.append(schedule);
  } else {
    root.append(node('p', 'empty-state container', translate('shows-later')));
  }
}

async function loadMovie() {
  if (!slug) throw new Error(translate('invalid-movie-link'));
  const data = await api(`/api/movies/${encodeURIComponent(slug)}`);
  render(data);
}

try { await loadMovie(); }
catch (error) { root.replaceChildren(node('div', 'error-state container', error.message)); }
