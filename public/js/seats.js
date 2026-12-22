import { api, formatAlmatyDate, formatShowTime, formatTenge, seatLabel } from './api.js';
import { showMessage } from './ui.js';
import { translate } from './i18n.js';

const screeningId = new URLSearchParams(location.search).get('screening');
const state = { screening: null, seats: [], selected: new Map(), booking: null, creatingBooking: false, user: null };
const map = document.getElementById('seat-map');
const selectedList = document.getElementById('selected-list');
const totalNode = document.getElementById('selected-total');
const reserveButton = document.getElementById('reserve-button');
const paymentDialog = document.getElementById('payment-dialog');
const authDialog = document.getElementById('checkout-auth-dialog');
const ticketDialog = document.getElementById('ticket-dialog');
const bookingForm = document.getElementById('booking-form');
const authForm = document.getElementById('checkout-auth-form');
let authMode = 'register';

function el(tag, className = '', text = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function applyUserToOrder(user) {
  state.user = user;
  const accountLink = document.querySelector('.account-link');
  if (accountLink) {
    accountLink.textContent = user ? user.fullName.split(' ')[0] : translate('sign-in');
    accountLink.classList.toggle('account-link--signed-in', Boolean(user));
  }
  const profileSummary = document.getElementById('customer-profile-summary');
  const hint = document.getElementById('checkout-auth-hint');
  profileSummary.hidden = !user;
  hint.hidden = Boolean(user);
  if (user) {
    document.getElementById('customer-profile-name').textContent = user.fullName;
    document.getElementById('customer-profile-email').textContent = user.email;
  }
}

function renderSummary(screening) {
  const root = document.getElementById('screening-summary'); root.replaceChildren();
  const art = el('div', `screening-summary__poster film-art film-art--${screening.posterTheme}`);
  const meta = el('div', 'screening-summary__meta');
  meta.append(el('p', 'eyebrow eyebrow--dark', `${screening.genre} · ${screening.ageRating}+`),
    el('h1', '', screening.movieTitle),
    el('p', 'screening-summary__cinema', `${screening.cinemaName} · ${screening.cityName}`),
    el('p', '', `${formatAlmatyDate(screening.startsAt, { weekday: 'long', day: 'numeric', month: 'long' })} · ${formatShowTime(screening.startsAt)} · ${screening.hallName} · ${screening.screenFormat}`));
  root.append(art, meta);
  const backLink = document.getElementById('back-to-movie');
  backLink.href = `/movie.html?slug=${encodeURIComponent(screening.movieSlug)}#schedule`;
}

function renderSeats() {
  map.replaceChildren();
  const rows = new Map();
  state.seats.forEach((seat) => {
    if (!rows.has(seat.rowNumber)) rows.set(seat.rowNumber, []);
    rows.get(seat.rowNumber).push(seat);
  });
  for (const [rowNumber, seats] of rows) {
    const row = el('div', 'seat-row');
    row.append(el('span', 'seat-row__number', String(rowNumber)));
    const buttons = el('div', 'seat-row__seats');
    seats.forEach((seat, index) => {
      const selected = state.selected.has(seat.id);
      const type = seat.seatType === 'standard' ? '' : ` seat-button--${seat.seatType}`;
      const button = el('button', `seat-button${type}${seat.occupied ? ' seat-button--occupied' : ''}${selected ? ' seat-button--selected' : ''}`, String(seat.seatNumber));
      button.type = 'button';
      button.disabled = seat.occupied;
      const status = seat.occupied ? translate('seat-label-occupied') : selected ? translate('seat-label-selected') : translate('seat-label-free');
      button.setAttribute('aria-label', `${seatLabel(seat)}, ${formatTenge(seat.priceTenge)}, ${status}`);
      button.setAttribute('aria-pressed', String(selected));
      button.title = `${seatLabel(seat)} · ${formatTenge(seat.priceTenge)}`;
      if (index === 5) button.classList.add('seat-button--aisle');
      button.addEventListener('click', () => {
        if (state.selected.has(seat.id)) state.selected.delete(seat.id);
        else if (state.selected.size < 8) state.selected.set(seat.id, seat);
        else showMessage(document.getElementById('booking-message'), translate('max-eight-seats'), true);
        renderSeats(); renderSelection();
      });
      buttons.append(button);
    });
    row.append(buttons, el('span', 'seat-row__number', String(rowNumber))); map.append(row);
  }
}

function renderSelection() {
  selectedList.replaceChildren();
  const seats = [...state.selected.values()];
  let total = 0;
  seats.forEach((seat) => {
    total += Number(seat.priceTenge);
    const item = el('div', 'selected-seat');
    const name = el('span', '', seatLabel(seat));
    const price = el('strong', '', formatTenge(seat.priceTenge));
    const remove = el('button', 'selected-seat__remove', '×');
    remove.type = 'button'; remove.setAttribute('aria-label', translate('seat-remove', { seat: seatLabel(seat) }));
    remove.addEventListener('click', () => { state.selected.delete(seat.id); renderSeats(); renderSelection(); });
    item.append(name, price, remove); selectedList.append(item);
  });
  if (!seats.length) selectedList.append(el('p', 'muted', translate('select-seat-first')));
  totalNode.textContent = formatTenge(total);
  reserveButton.disabled = seats.length === 0;
}

function renderTicket(ticket) {
  document.getElementById('ticket-code').textContent = ticket.ticketCode;
  const detail = document.getElementById('ticket-detail'); detail.replaceChildren();
  detail.append(el('h3', '', ticket.movieTitle),
    el('p', '', `${ticket.cinemaName} · ${ticket.cityName}`),
    el('p', '', `${formatAlmatyDate(ticket.startsAt, { weekday: 'long', day: 'numeric', month: 'long' })} · ${formatShowTime(ticket.startsAt)} · ${ticket.hallName}`));
  const seatNames = ticket.seats.map((seat) => seatLabel(seat)).join(' · ');
  detail.append(el('p', 'ticket-detail__seats', seatNames),
    el('p', 'ticket-detail__total', translate('ticket-total', { amount: formatTenge(ticket.totalTenge) })));
  ticketDialog.showModal();
}

async function createBooking() {
  if (!state.user || state.creatingBooking) return;
  if (!bookingForm.reportValidity() || state.selected.size === 0) return;
  reserveButton.disabled = true;
  state.creatingBooking = true;
  showMessage(document.getElementById('booking-message'), translate('booking-created'));
  try {
    const { booking } = await api('/api/bookings', {
      method: 'POST',
      body: {
        screeningId: Number(screeningId),
        seatIds: [...state.selected.keys()],
        customerName: state.user.fullName,
        customerEmail: state.user.email
      }
    });
    state.booking = booking;
    showMessage(document.getElementById('booking-message'), translate('booking-held'));
    const summary = document.getElementById('demo-ticket-summary'); summary.replaceChildren();
    summary.append(el('strong', '', state.screening.movieTitle),
      el('span', '', `${state.screening.cinemaName} · ${formatShowTime(state.screening.startsAt)}`),
      el('span', '', [...state.selected.values()].map(seatLabel).join(' · ')),
      el('span', 'demo-ticket-summary__amount', formatTenge(booking.totalTenge)));
    paymentDialog.showModal();
  } catch (error) {
    showMessage(document.getElementById('booking-message'), error.message, true);
    reserveButton.disabled = state.selected.size === 0;
    try {
      const { seats } = await api(`/api/screenings/${encodeURIComponent(screeningId)}`);
      state.seats = seats;
      for (const seatId of state.selected.keys()) {
        if (seats.find((seat) => seat.id === seatId)?.occupied) state.selected.delete(seatId);
      }
      renderSeats(); renderSelection();
    } catch { /* Keep the original booking error visible. */ }
  } finally {
    state.creatingBooking = false;
  }
}

function setAuthMode(mode) {
  authMode = mode;
  const name = authForm.elements.fullName;
  const password = authForm.elements.password;
  const loggingIn = mode === 'login';
  document.getElementById('checkout-auth-name-field').hidden = loggingIn;
  name.required = !loggingIn;
  password.minLength = loggingIn ? 1 : 8;
  password.autocomplete = loggingIn ? 'current-password' : 'new-password';
  document.getElementById('checkout-auth-submit').textContent = translate(loggingIn ? 'auth-login' : 'auth-register');
  document.getElementById('checkout-auth-toggle').textContent = translate(loggingIn ? 'auth-switch-register' : 'auth-switch-login');
  showMessage(document.getElementById('checkout-auth-message'), '');
}

bookingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!state.user) {
    setAuthMode('register');
    authDialog.showModal();
    return;
  }
  await createBooking();
});

document.getElementById('checkout-auth-toggle').addEventListener('click', () => {
  setAuthMode(authMode === 'register' ? 'login' : 'register');
});

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!authForm.reportValidity()) return;
  const submit = document.getElementById('checkout-auth-submit');
  submit.disabled = true;
  showMessage(document.getElementById('checkout-auth-message'), translate(authMode === 'register' ? 'registering' : 'profile-loading'));
  try {
    const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const body = {
      email: authForm.elements.email.value.trim(),
      password: authForm.elements.password.value
    };
    if (authMode === 'register') body.fullName = authForm.elements.fullName.value.trim();
    const { user } = await api(endpoint, { method: 'POST', body });
    applyUserToOrder(user);
    authForm.reset();
    authDialog.close();
    await createBooking();
  } catch (error) {
    showMessage(document.getElementById('checkout-auth-message'), error.message, true);
  } finally {
    submit.disabled = false;
  }
});

function connectLiveSeatUpdates() {
  const feed = new EventSource(`/api/events/screenings/${encodeURIComponent(screeningId)}`);
  feed.addEventListener('seats-updated', async () => {
    if (state.booking || state.creatingBooking) return;
    try {
      const previous = new Set(state.selected.keys());
      const { seats } = await api(`/api/screenings/${encodeURIComponent(screeningId)}`);
      state.seats = seats;
      let lostSelection = false;
      for (const seatId of previous) {
        const seat = seats.find((item) => item.id === seatId);
        if (!seat || seat.occupied) { state.selected.delete(seatId); lostSelection = true; }
      }
      renderSeats(); renderSelection();
      if (lostSelection) showMessage(document.getElementById('booking-message'), translate('booking-seat-taken'), true);
    } catch {
      // EventSource retries automatically; a missed event can be recovered by reloading.
    }
  });
  window.addEventListener('pagehide', () => feed.close(), { once: true });
}

document.getElementById('confirm-demo').addEventListener('click', async (event) => {
  if (!state.booking) return;
  const button = event.currentTarget; button.disabled = true;
  showMessage(document.getElementById('payment-message'), translate('payment-confirming'));
  try {
    const result = await api(`/api/bookings/${state.booking.id}/pay-demo`, {
      method: 'POST', body: { token: state.booking.checkoutToken }
    });
    state.booking.status = 'paid_demo';
    paymentDialog.close();
    renderTicket(result.ticket);
  } catch (error) {
    showMessage(document.getElementById('payment-message'), error.message, true);
    button.disabled = false;
  }
});

document.getElementById('close-ticket').addEventListener('click', () => { ticketDialog.close(); location.reload(); });
paymentDialog.addEventListener('close', async () => {
  const pending = state.booking && state.booking.status !== 'paid_demo' ? state.booking : null;
  if (pending) {
    state.booking = null;
    reserveButton.disabled = true;
    showMessage(document.getElementById('booking-message'), translate('booking-releasing'));
    try {
      await api(`/api/bookings/${pending.id}/cancel-demo`, { method: 'POST', body: { token: pending.checkoutToken } });
      state.selected.clear(); renderSeats(); renderSelection();
      showMessage(document.getElementById('booking-message'), translate('booking-cancelled'));
    } catch (error) {
      showMessage(document.getElementById('booking-message'), error.message, true);
      reserveButton.disabled = state.selected.size === 0;
    }
  }
  document.getElementById('confirm-demo').disabled = false;
});

try {
  const { user } = await api('/api/auth/me');
  applyUserToOrder(user);
} catch {
  applyUserToOrder(null);
}

try {
  if (!/^\d+$/.test(screeningId || '')) throw new Error(translate('invalid-screening-link'));
  const { screening, seats } = await api(`/api/screenings/${encodeURIComponent(screeningId)}`);
  state.screening = screening; state.seats = seats;
  renderSummary(screening); renderSeats(); renderSelection(); connectLiveSeatUpdates();
} catch (error) {
  document.getElementById('screening-summary').replaceChildren(el('p', 'error-state', error.message));
  bookingForm.hidden = true;
  map.replaceChildren();
}
