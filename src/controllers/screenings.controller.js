import Joi from 'joi';
import { findScreening, listScreeningSeats } from '../models/screenings.model.js';
import { HttpError } from '../utils/http-error.js';

const idSchema = Joi.number().integer().positive();

export async function detail(req, res) {
  const { error, value: id } = idSchema.validate(Number(req.params.id));
  if (error) throw new HttpError(400, 'Некорректный номер сеанса.');
  const language = ['ru', 'kk', 'en'].includes(req.query.lang) ? req.query.lang : 'ru';
  const screening = await findScreening(id, language);
  if (!screening) throw new HttpError(404, 'Сеанс уже прошел или не найден.');
  res.json({ screening, seats: await listScreeningSeats(id) });
}
