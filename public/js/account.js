import { api, formatAlmatyDate, formatShowTime, formatTenge, seatLabel } from './api.js';
import { showMessage } from './ui.js';
import { translate } from './i18n.js';

const authPanel = document.getElementById('auth-panel');
const profilePanel = document.getElementById('profile-panel');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

function el(tag, className = '', text = '') {
  const element = document.createElement(tag); if (className) element.className = className; if (text) element.textContent = text; return element;
}

function renderBookings(bookings) {
  const list = document.getElementById('booking-history'); list.replaceChildren();
  if (!bookings.length) { list.append(el('p', 'empty-state', translate('orders-empty'))); return; }
  bookings.forEach((booking) => {
    const card = el('article', 'booking-row');
    const main = el('div', 'booking-row__main');
    main.append(el('h3', '', booking.movieTitle),
      el('p', '', `${booking.cinemaName} · ${booking.cityName} · ${booking.hallName}`),
      el('p', '', `${formatAlmatyDate(booking.startsAt, { weekday: 'long', day: 'numeric', month: 'long' })} · ${formatShowTime(booking.startsAt)}`),
      el('p', 'booking-row__seats', booking.seats.map(seatLabel).join(' · ')));
    const side = el('div', 'booking-row__side');
    side.append(el('span', `order-status order-status--${booking.status}`, booking.status === 'paid_demo' ? translate('order-demo-paid') : translate('order-reserved')),
      el('strong', '', formatTenge(booking.totalTenge)), el('small', '', booking.ticketCode));
    card.append(main, side); list.append(card);
  });
}

async function loadProfile() {
  try {
    const { user } = await api('/api/auth/me');
    authPanel.hidden = true; profilePanel.hidden = false;
    document.getElementById('profile-name').textContent = user.fullName;
    document.getElementById('profile-email').textContent = translate('account-role', {
      email: user.email,
      role: user.role === 'admin' ? translate('role-admin') : translate('role-customer')
    });
    document.getElementById('admin-link').hidden = user.role !== 'admin';
    const { bookings } = await api('/api/bookings/mine');
    renderBookings(bookings);
  } catch {
    authPanel.hidden = false; profilePanel.hidden = true;
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault(); if (!loginForm.reportValidity()) return;
  const button = loginForm.querySelector('button[type="submit"]'); button.disabled = true;
  showMessage(document.getElementById('login-message'), translate('profile-loading'));
  try {
    await api('/api/auth/login', { method: 'POST', body: { email: loginForm.elements.email.value.trim(), password: loginForm.elements.password.value } });
    loginForm.reset(); await loadProfile();
  } catch (error) { showMessage(document.getElementById('login-message'), error.message, true); }
  finally { button.disabled = false; }
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault(); if (!registerForm.reportValidity()) return;
  const button = registerForm.querySelector('button[type="submit"]'); button.disabled = true;
  showMessage(document.getElementById('register-message'), translate('registering'));
  try {
    await api('/api/auth/register', { method: 'POST', body: {
      fullName: registerForm.elements.fullName.value.trim(),
      email: registerForm.elements.email.value.trim(),
      password: registerForm.elements.password.value
    } });
    registerForm.reset(); await loadProfile();
  } catch (error) { showMessage(document.getElementById('register-message'), error.message, true); }
  finally { button.disabled = false; }
});

document.getElementById('logout-button').addEventListener('click', async () => {
  await api('/api/auth/logout', { method: 'POST' }); await loadProfile();
});

await loadProfile();
