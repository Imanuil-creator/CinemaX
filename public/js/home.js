import { api, formatDateOnly, todayInAlmaty } from './api.js';
import { filmArt } from './ui.js';
import { currentLanguage, translate } from './i18n.js';
import { attachTrailer } from './trailers.js';

const premiereGrid = document.getElementById('premiere-grid');
const movieGrid = document.getElementById('movie-grid');
const initialFilter = new URLSearchParams(location.search).get('filter');
const state = { movies: [], filter: initialFilter === 'soon' ? 'soon' : 'all', query: '', heroIndex: 0 };
document.querySelectorAll('#movie-filters [data-filter]').forEach((button) => {
  button.classList.toggle('is-active', button.dataset.filter === state.filter);
});

function makeCard(movie) {
  const article = document.createElement('article');
  article.className = 'film-card';
  const link = document.createElement('a');
  link.className = 'film-card__poster-link';
  link.href = `/movie.html?slug=${encodeURIComponent(movie.slug)}`;
  link.append(filmArt(movie.posterTheme, movie.title, movie.slug));
  const ribbon = document.createElement('span');
  ribbon.className = 'film-card__rating';
  ribbon.textContent = `${movie.ageRating}+`;
  link.append(ribbon);
  const info = document.createElement('div');
  info.className = 'film-card__info';
  const genre = document.createElement('p'); genre.className = 'film-card__genre'; genre.textContent = movie.genre;
  const title = document.createElement('h3'); title.className = 'film-card__title'; title.textContent = movie.title;
  const release = document.createElement('p'); release.className = 'film-card__release';
  release.textContent = movie.releaseDate > todayInAlmaty()
    ? translate('release-from', { date: formatDateOnly(movie.releaseDate, { day: 'numeric', month: 'short' }) })
    : translate('shows-today');
  const action = document.createElement('a'); action.className = 'film-card__action'; action.href = link.href; action.textContent = translate('show-schedule');
  info.append(genre, title, release, action); article.append(link, info);
  return article;
}

function renderMovies() {
  const today = todayInAlmaty();
  const filtered = state.movies.filter((movie) => {
    const matchesText = `${movie.title} ${movie.genre}`.toLocaleLowerCase(currentLanguage()).includes(state.query);
    const matchesFilter = state.filter === 'all'
      || (state.filter === 'premieres' && movie.isPremiere)
      || (state.filter === 'soon' && movie.releaseDate > today);
    return matchesText && matchesFilter;
  });
  movieGrid.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement('p'); empty.className = 'empty-state'; empty.textContent = translate('search-empty'); movieGrid.append(empty); return;
  }
  filtered.forEach((movie) => movieGrid.append(makeCard(movie)));
}

function heroFilms() {
  return state.movies.slice(0, 12);
}

function premiereFilms() {
  return state.movies.filter((movie) => movie.isPremiere);
}

function setHero() {
  const films = heroFilms();
  if (!films.length) return;
  state.heroIndex %= films.length;
  const movie = films[state.heroIndex % films.length];
  const art = document.getElementById('hero-art');
  art.className = `hero__art film-art film-art--${movie.posterTheme} film-art--${movie.slug}`;
  art.setAttribute('aria-label', translate('poster-aria', { title: movie.title }));
  document.getElementById('hero-title').textContent = movie.title;
  document.getElementById('hero-kicker').textContent = `${movie.genre} · ${movie.ageRating}+`;
  const href = `/movie.html?slug=${encodeURIComponent(movie.slug)}`;
  document.getElementById('hero-buy').href = href;
  document.getElementById('hero-info').href = href;
  document.getElementById('hero-counter').textContent = `${String(state.heroIndex + 1).padStart(2, '0')} / ${String(films.length).padStart(2, '0')}`;
  attachTrailer(document.getElementById('hero-video'), document.getElementById('hero-audio-toggle'), movie.slug);
}

function moveHero(direction) {
  const count = heroFilms().length;
  if (!count) return;
  state.heroIndex = (state.heroIndex + direction + count) % count;
  setHero();
}

function renderPremieres() {
  premiereGrid.replaceChildren();
  const premieres = premiereFilms();
  if (!premieres.length) {
    const empty = document.createElement('p'); empty.className = 'empty-state'; empty.textContent = translate('premieres-empty'); premiereGrid.append(empty); return;
  }
  premieres.forEach((movie) => premiereGrid.append(makeCard(movie)));
}

function renderCinemas(cinemas) {
  const root = document.getElementById('cinema-preview-list'); root.replaceChildren();
  cinemas.slice(0, 2).forEach((cinema) => {
    const item = document.createElement('article'); item.className = 'cinema-preview__item';
    const eyebrow = document.createElement('span'); eyebrow.className = 'cinema-preview__icon'; eyebrow.textContent = 'CX';
    const details = document.createElement('div');
    const name = document.createElement('h3'); name.textContent = cinema.name;
    const address = document.createElement('p'); address.textContent = cinema.address;
    details.append(name, address);
    const badge = document.createElement('span'); badge.className = 'cinema-preview__halls'; badge.textContent = translate('cinema-halls', { count: cinema.hallCount });
    item.append(eyebrow, details, badge); root.append(item);
  });
}

document.getElementById('movie-search').addEventListener('input', (event) => {
  state.query = event.currentTarget.value.trim().toLocaleLowerCase(currentLanguage()); renderMovies();
});
document.getElementById('movie-filters').addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]'); if (!button) return;
  state.filter = button.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach((chip) => chip.classList.toggle('is-active', chip === button));
  renderMovies();
});
document.getElementById('hero-prev').addEventListener('click', () => moveHero(-1));
document.getElementById('hero-next').addEventListener('click', () => moveHero(1));
try {
  const [{ movies }, { cinemas }] = await Promise.all([
    api('/api/movies'), api('/api/cinemas')
  ]);
  state.movies = movies;
  if (!movies.length) {
    document.getElementById('hero-title').hidden = true;
    document.getElementById('hero-load-error').hidden = false;
    document.getElementById('hero-load-error').textContent = translate('hero-empty-error');
    document.querySelector('.hero__actions').hidden = true;
    document.querySelector('.hero__controls').hidden = true;
  } else {
    setHero();
    renderPremieres(); renderMovies(); renderCinemas(cinemas);
  }
} catch (error) {
  document.getElementById('hero-title').hidden = true;
  document.getElementById('hero-load-error').hidden = false;
  document.getElementById('hero-load-error').textContent = translate('hero-data-error');
  document.querySelector('.hero__actions').hidden = true;
  document.querySelector('.hero__controls').hidden = true;
  [premiereGrid, movieGrid, document.getElementById('cinema-preview-list')].forEach((node) => {
    const notice = document.createElement('p'); notice.className = 'error-state'; notice.textContent = error.message; node.replaceChildren(notice);
  });
}
