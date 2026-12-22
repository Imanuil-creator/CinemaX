import { currentLanguage, translate } from './i18n.js';

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  const options = { method, headers, credentials: 'same-origin' };
  if (method !== 'GET' && method !== 'HEAD') {
    headers['X-CinemaX-Request'] = 'cinemax-ui';
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body ?? {});
  }
  const localizedPath = /^\/api\/(movies|screenings|cinemas|bookings|admin\/movies)(?:\/|$)/.test(path)
    ? `${path}${path.includes('?') ? '&' : '?'}lang=${encodeURIComponent(currentLanguage())}`
    : path;
  let response;
  try {
    response = await fetch(localizedPath, options);
  } catch {
    throw new Error(translate('connection-error'));
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const knownMessages = {
      'Аккаунт с этой почтой уже существует.': 'account-exists',
      'Неправильная почта или пароль.': 'invalid-credentials',
      'Проверьте имя, почту и пароль.': 'auth-validation',
      'Слишком много попыток. Попробуйте позже.': 'auth-rate-limit',
      'Выберите от 1 до 8 мест и укажите имя с корректной почтой.': 'booking-invalid',
      'Сеанс уже прошел или не найден.': 'showtime-unavailable',
      'Одно из мест уже заняли. Обновите схему зала и выберите другие места.': 'seat-conflict',
      'Время бронирования истекло. Выберите места еще раз.': 'checkout-expired',
      'Заказ не найден. Обновите страницу и выберите места заново.': 'order-not-found'
    };
    const messageKey = knownMessages[data.message];
    const message = messageKey ? translate(messageKey)
      : currentLanguage() === 'ru' ? data.message || translate('server-error', { status: response.status })
        : translate('request-failed');
    throw new Error(message);
  }
  return data;
}

export function formatTenge(amount) {
  const locale = { ru: 'ru-KZ', kk: 'kk-KZ', en: 'en-KZ' }[currentLanguage()];
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Number(amount) || 0)} ₸`;
}

export function almatyParts(value) {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Almaty', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date);
  const item = (type) => parts.find((part) => part.type === type).value;
  return { date: `${item('year')}-${item('month')}-${item('day')}`, dateObject: date };
}

export function formatShowTime(value) {
  const locale = { ru: 'ru-KZ', kk: 'kk-KZ', en: 'en-KZ' }[currentLanguage()];
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Almaty', hour: '2-digit', minute: '2-digit', hour12: false
  }).format(new Date(value));
}

export function formatAlmatyDate(value, options = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const locale = { ru: 'ru-KZ', kk: 'kk-KZ', en: 'en-KZ' }[currentLanguage()];
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'Asia/Almaty' }).format(new Date(value));
}

export function formatDateOnly(value, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  const date = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00+05:00`) : new Date(value);
  const locale = { ru: 'ru-KZ', kk: 'kk-KZ', en: 'en-KZ' }[currentLanguage()];
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'Asia/Almaty' }).format(date);
}

export function todayInAlmaty() {
  return almatyParts(new Date()).date;
}

export function seatLabel(seat) {
  return translate('seat-row-label', { row: seat.rowNumber, seat: seat.seatNumber });
}
