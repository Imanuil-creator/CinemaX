import jwt from 'jsonwebtoken';
import { HttpError } from '../utils/http-error.js';

function readToken(req) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET не задан в окружении.');
  const token = req.cookies?.cinemax_token;
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

export function setAuthCookie(res, user) {
  const token = jwt.sign(
    { sub: String(user.id), email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '8h', issuer: 'cinemax' }
  );
  res.cookie('cinemax_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 8 * 60 * 60 * 1000
  });
}

export function optionalAuth(req, _res, next) {
  const claims = readToken(req);
  if (claims) req.user = { id: Number(claims.sub), email: claims.email, role: claims.role };
  next();
}

export function requireAuth(req, _res, next) {
  const claims = readToken(req);
  if (!claims) return next(new HttpError(401, 'Войдите, чтобы открыть этот раздел.'));
  req.user = { id: Number(claims.sub), email: claims.email, role: claims.role };
  next();
}

export function requireAdmin(req, _res, next) {
  const claims = readToken(req);
  if (!claims) return next(new HttpError(401, 'Сначала войдите в систему.'));
  if (claims.role !== 'admin') return next(new HttpError(403, 'Этот раздел доступен администратору.'));
  req.user = { id: Number(claims.sub), email: claims.email, role: claims.role };
  next();
}
