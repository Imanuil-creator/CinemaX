import { HttpError } from '../utils/http-error.js';

export function guardBrowserMutations(req, _res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) || !req.path.startsWith('/api/')) return next();

  const expectedOrigin = process.env.APP_ORIGIN || `${req.protocol}://${req.get('host')}`;
  const origin = req.get('origin');
  if (origin && origin !== expectedOrigin) return next(new HttpError(403, 'Запрос с этого сайта не разрешен.'));
  if (req.get('x-cinemax-request') !== 'cinemax-ui') {
    return next(new HttpError(403, 'Запрос не прошел проверку источника.'));
  }
  if (!req.is('application/json')) return next(new HttpError(415, 'Ожидается JSON-запрос.'));
  next();
}
