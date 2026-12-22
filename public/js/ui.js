import { api } from './api.js';
import { applyTranslations, currentLanguage, translate } from './i18n.js';

const themes = new Set(['aurora', 'desert', 'amber', 'mint', 'noir', 'violet']);

export function filmArt(theme, title = '', slug = '') {
  const art = document.createElement('div');
  const filmClass = /^[a-z0-9-]+$/.test(slug) ? ` film-art--${slug}` : '';
  art.className = `film-art film-art--${themes.has(theme) ? theme : 'aurora'}${filmClass}`;
  art.setAttribute('role', 'img');
  art.setAttribute('aria-label', title ? translate('poster-aria', { title }) : translate('film-poster-aria'));
  for (const className of ['film-art__halo', 'film-art__orb', 'film-art__horizon']) {
    const shape = document.createElement('span');
    shape.className = className;
    shape.setAttribute('aria-hidden', 'true');
    art.append(shape);
  }
  const label = document.createElement('span');
  label.className = 'film-art__label';
  label.textContent = title;
  art.append(label);
  return art;
}

export function showMessage(element, message, isError = false) {
  if (!element) return;
  element.textContent = message || '';
  element.classList.toggle('is-error', Boolean(isError));
  element.classList.toggle('is-success', Boolean(message) && !isError);
}

async function updateAccountLink() {
  const link = document.querySelector('.account-link');
  if (!link) return;
  try {
    const { user } = await api('/api/auth/me');
    link.textContent = user.fullName.split(' ')[0];
    link.classList.add('account-link--signed-in');
  } catch {
    link.textContent = translate('sign-in');
  }
}

const navToggle = document.getElementById('nav-toggle');
const nav = document.getElementById('primary-nav');
navToggle?.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('site-nav--open');
  navToggle.setAttribute('aria-expanded', String(isOpen));
});

const languageSelect = document.getElementById('language-select');
if (languageSelect) {
  languageSelect.value = currentLanguage();
  applyTranslations(languageSelect.value);
  languageSelect.addEventListener('change', () => {
    localStorage.setItem('cinemax-language', languageSelect.value);
    window.location.reload();
  });
}

document.querySelectorAll('[data-current-year]').forEach((node) => { node.textContent = String(new Date().getFullYear()); });
updateAccountLink();
