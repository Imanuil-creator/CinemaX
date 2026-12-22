import bcrypt from 'bcryptjs';
import Joi from 'joi';
import { findUserByEmail, createUser, getUserById } from '../models/auth.model.js';
import { setAuthCookie } from '../middleware/auth.js';
import { HttpError } from '../utils/http-error.js';

const registerSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(80).required(),
  email: Joi.string().trim().lowercase().email().max(254).required(),
  password: Joi.string().min(8).max(100).required()
});
const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().max(254).required(),
  password: Joi.string().min(1).max(100).required()
});

function validated(schema, input) {
  const { error, value } = schema.validate(input, { abortEarly: false, stripUnknown: true });
  if (error) throw new HttpError(400, 'Проверьте имя, почту и пароль.');
  return value;
}

export async function register(req, res) {
  const input = validated(registerSchema, req.body);
  if (await findUserByEmail(input.email)) throw new HttpError(409, 'Аккаунт с этой почтой уже существует.');
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await createUser({ fullName: input.fullName, email: input.email, passwordHash });
  setAuthCookie(res, user);
  res.status(201).json({ user });
}

export async function login(req, res) {
  const input = validated(loginSchema, req.body);
  const user = await findUserByEmail(input.email);
  const passwordMatches = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
  if (!passwordMatches) throw new HttpError(401, 'Неправильная почта или пароль.');
  setAuthCookie(res, user);
  res.json({ user: { id: user.id, fullName: user.fullName, email: user.email, role: user.role } });
}

export function logout(_req, res) {
  res.clearCookie('cinemax_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  });
  res.json({ message: 'Вы вышли из аккаунта.' });
}

export async function me(req, res) {
  const user = await getUserById(req.user.id);
  if (!user) throw new HttpError(401, 'Аккаунт не найден. Войдите снова.');
  res.json({ user });
}
