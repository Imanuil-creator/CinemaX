import { api, formatDateOnly } from './api.js';
import { showMessage } from './ui.js';
import { translate } from './i18n.js';

const authNotice = document.getElementById('admin-auth-required');
const workspace = document.getElementById('admin-workspace');
const form = document.getElementById('movie-form');
const list = document.getElementById('admin-movie-list');
const status = document.getElementById('admin-message');

function el(tag, className = '', text = '') {
  const element = document.createElement(tag); if (className) element.className = className; if (text) element.textContent = text; return element;
}

function renderMovies(movies) {
  list.replaceChildren();
  movies.forEach((movie) => {
    const row = el('article', 'admin-movie-row');
    const copy = el('div');
    copy.append(el('h3', '', movie.title), el('p', '', `${movie.genre} · ${movie.ageRating}+ · ${movie.durationMin} ${translate('minute-short')}`),
      el('small', '', `${movie.slug} · ${formatDateOnly(movie.releaseDate)}`));
    const actions = el('div', 'admin-movie-row__actions');
    const edit = el('button', 'button button--small button--ghost-dark', translate('edit-button')); edit.type = 'button';
    edit.addEventListener('click', () => fillForm(movie));
    const remove = el('button', 'button button--small button--danger-ghost', translate('hide-button')); remove.type = 'button';
    remove.addEventListener('click', async () => {
      if (!window.confirm(translate('movie-hidden-confirm', { title: movie.title }))) return;
      try { await api(`/api/admin/movies/${movie.id}`, { method: 'DELETE' }); await loadMovies(); showMessage(status, translate('movie-hidden')); }
      catch (error) { showMessage(status, error.message, true); }
    });
    actions.append(edit, remove); row.append(copy, actions); list.append(row);
  });
}

function fillForm(movie) {
  form.elements.id.value = movie.id;
  form.elements.slug.value = movie.slug;
  form.elements.title.value = movie.sourceTitle || movie.title;
  form.elements.genre.value = movie.sourceGenre || movie.genre;
  form.elements.ageRating.value = movie.ageRating;
  form.elements.durationMin.value = movie.durationMin;
  form.elements.releaseDate.value = String(movie.releaseDate).slice(0, 10);
  form.elements.posterTheme.value = movie.posterTheme;
  form.elements.synopsis.value = movie.sourceSynopsis || movie.synopsis;
  form.elements.isPremiere.checked = movie.isPremiere;
  document.getElementById('movie-form-title').textContent = translate('edit-movie');
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function loadMovies() {
  const { movies } = await api('/api/admin/movies');
  renderMovies(movies);
}

try {
  const { user } = await api('/api/auth/me');
  if (user.role !== 'admin') throw new Error(translate('admin-only'));
  authNotice.hidden = true; workspace.hidden = false;
  await loadMovies();
} catch (error) {
  authNotice.hidden = false;
  const message = el('p', 'error-state', error.message);
  authNotice.append(message);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault(); if (!form.reportValidity()) return;
  const id = form.elements.id.value;
  const movie = {
    slug: form.elements.slug.value.trim().toLowerCase(),
    title: form.elements.title.value.trim(),
    genre: form.elements.genre.value.trim(),
    ageRating: Number(form.elements.ageRating.value),
    durationMin: Number(form.elements.durationMin.value),
    releaseDate: form.elements.releaseDate.value,
    posterTheme: form.elements.posterTheme.value,
    synopsis: form.elements.synopsis.value.trim(),
    isPremiere: form.elements.isPremiere.checked
  };
  const button = form.querySelector('[type="submit"]'); button.disabled = true;
  try {
    await api(id ? `/api/admin/movies/${id}` : '/api/admin/movies', { method: id ? 'PUT' : 'POST', body: movie });
    form.reset(); form.elements.id.value = '';
    document.getElementById('movie-form-title').textContent = translate('add-movie');
    showMessage(status, id ? translate('movie-saved') : translate('movie-added'));
    await loadMovies();
  } catch (error) { showMessage(status, error.message, true); }
  finally { button.disabled = false; }
});

document.getElementById('reset-movie-form').addEventListener('click', () => {
  form.reset(); form.elements.id.value = ''; document.getElementById('movie-form-title').textContent = translate('add-movie'); showMessage(status, '');
});
