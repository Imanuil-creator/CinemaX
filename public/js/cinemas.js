import { api } from './api.js';
import { translate } from './i18n.js';
import './ui.js';

const root = document.getElementById('cinema-list');

function makeCinema(cinema) {
  const article = document.createElement('article'); article.className = 'cinema-card';
  const media = document.createElement('div'); media.className = 'cinema-card__media';
  const mark = document.createElement('span'); mark.textContent = 'CX'; mark.className = 'cinema-card__mark';
  const orb = document.createElement('span'); orb.className = 'cinema-card__orb'; orb.setAttribute('aria-hidden', 'true');
  media.append(mark, orb);
  const copy = document.createElement('div'); copy.className = 'cinema-card__copy';
  const name = document.createElement('h2'); name.textContent = cinema.name;
  const city = document.createElement('p'); city.className = 'cinema-card__city'; city.textContent = cinema.cityName;
  const address = document.createElement('p'); address.textContent = cinema.address;
  const halls = document.createElement('span'); halls.className = 'cinema-card__badge'; halls.textContent = translate('cinema-halls', { count: cinema.hallCount });
  const link = document.createElement('a'); link.className = 'text-link'; link.href = '/#movies'; link.textContent = translate('cinema-select-film');
  copy.append(city, name, address, halls, link); article.append(media, copy); return article;
}

async function load() {
  root.replaceChildren();
  const { cinemas } = await api('/api/cinemas');
  if (!cinemas.length) { const empty = document.createElement('p'); empty.className = 'empty-state'; empty.textContent = translate('cinemas-empty'); root.append(empty); return; }
  cinemas.forEach((cinema) => root.append(makeCinema(cinema)));
}

function showError(error) { root.replaceChildren(Object.assign(document.createElement('p'), { className: 'error-state', textContent: error.message })); }
load().catch(showError);
