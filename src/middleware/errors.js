import { HttpError } from '../utils/http-error.js';

export function notFound(_req, _res, next) {
  next(new HttpError(404, 'Страница или запись не найдена.'));
}

export function errorHandler(error, _req, res, _next) {
  if (error.code === '23505') {
    return res.status(409).json({ message: 'Такая запись уже существует или место только что заняли.' });
  }
  if (error.code === '23503') {
    return res.status(409).json({ message: 'Нельзя удалить запись, пока на нее ссылаются сеансы или билеты.' });
  }
  if (error.code === '23514') {
    return res.status(400).json({ message: 'Место не относится к залу выбранного сеанса.' });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Тело запроса содержит некорректный JSON.' });
  }
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    message: status >= 500 ? 'Сервис временно недоступен. Проверьте соединение с базой данных.' : error.message,
    ...(error.details ? { details: error.details } : {})
  });
}
