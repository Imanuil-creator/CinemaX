import Joi from 'joi';
import { createBooking, confirmDemoPayment, cancelDemoReservation, listUserBookings } from '../services/booking.service.js';
import { HttpError } from '../utils/http-error.js';

const createSchema = Joi.object({
  screeningId: Joi.number().integer().positive().required(),
  seatIds: Joi.array().items(Joi.number().integer().positive()).min(1).max(8).unique().required(),
  customerName: Joi.string().trim().min(2).max(80).required(),
  customerEmail: Joi.string().trim().lowercase().email().max(254).required()
});
const paymentSchema = Joi.object({ token: Joi.string().length(43).required() });

export async function create(req, res) {
  const { error, value } = createSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) throw new HttpError(400, 'Выберите от 1 до 8 мест и укажите имя с корректной почтой.');
  const booking = await createBooking({ ...value, userId: req.user?.id });
  res.status(201).json({ booking, paymentMode: 'demo' });
}

export async function confirmDemo(req, res) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Некорректный номер заказа.');
  const { error, value } = paymentSchema.validate(req.body, { abortEarly: true, stripUnknown: true });
  if (error) throw new HttpError(400, 'Не найден ключ подтверждения заказа.');
  const language = ['ru', 'kk', 'en'].includes(req.query.lang) ? req.query.lang : 'ru';
  const ticket = await confirmDemoPayment(id, value.token, language);
  res.json({ ticket, paymentMode: 'demo', chargedAmount: 0 });
}

export async function cancelDemo(req, res) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Некорректный номер заказа.');
  const { error, value } = paymentSchema.validate(req.body, { abortEarly: true, stripUnknown: true });
  if (error) throw new HttpError(400, 'Не найден ключ подтверждения заказа.');
  await cancelDemoReservation(id, value.token);
  res.json({ message: 'Резерв отменен.' });
}

export async function mine(req, res) {
  const language = ['ru', 'kk', 'en'].includes(req.query.lang) ? req.query.lang : 'ru';
  res.json({ bookings: await listUserBookings(req.user.id, language) });
}
