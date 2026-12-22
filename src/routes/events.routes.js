import { Router } from 'express';
import Joi from 'joi';
import { findScreening } from '../models/screenings.model.js';
import { subscribeToScreening } from '../services/events.service.js';
import { HttpError } from '../utils/http-error.js';

const router = Router();
router.get('/screenings/:id', async (req, res) => {
  const { error, value: id } = Joi.number().integer().positive().validate(Number(req.params.id));
  if (error) throw new HttpError(400, 'Некорректный номер сеанса.');
  if (!await findScreening(id)) throw new HttpError(404, 'Сеанс уже прошел или не найден.');
  subscribeToScreening(id, res);
});

export default router;
