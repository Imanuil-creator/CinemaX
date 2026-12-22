import { createHash, randomBytes } from 'node:crypto';
import { pool } from '../db/pool.js';
import { publishScreeningAvailability } from './events.service.js';
import { HttpError } from '../utils/http-error.js';

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export async function createBooking({ screeningId, seatIds, customerName, customerEmail, userId }) {
  const connection = await pool.connect();
  const checkoutToken = randomBytes(32).toString('base64url');
  const ticketCode = `CX-${randomBytes(5).toString('hex').toUpperCase()}`;
  try {
    await connection.query('BEGIN');
    await connection.query(
      `DELETE FROM bookings WHERE status='pending' AND expires_at <= NOW()`
    );
    const screeningResult = await connection.query(
      `SELECT id, auditorium_id AS "auditoriumId", base_price_tenge AS "basePriceTenge"
       FROM screenings WHERE id=$1 AND starts_at > NOW() FOR UPDATE`, [screeningId]
    );
    const screening = screeningResult.rows[0];
    if (!screening) throw new HttpError(404, 'Сеанс уже прошел или не найден.');

    const seatsResult = await connection.query(
      `SELECT id, seat_type AS "seatType" FROM seats
       WHERE auditorium_id=$1 AND id = ANY($2::bigint[]) ORDER BY row_number, seat_number`,
      [screening.auditoriumId, seatIds]
    );
    if (seatsResult.rowCount !== seatIds.length) {
      throw new HttpError(400, 'Одно или несколько мест не относятся к выбранному залу.');
    }

    const bookingResult = await connection.query(
      `INSERT INTO bookings (screening_id, user_id, customer_name,
         customer_email, ticket_code, payment_token_hash)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING id, ticket_code AS "ticketCode", expires_at AS "expiresAt"`,
      [screeningId, userId || null, customerName, customerEmail, ticketCode,
        hashToken(checkoutToken)]
    );
    const booking = bookingResult.rows[0];
    let totalTenge = 0;
    for (const seat of seatsResult.rows) {
      const multiplier = seat.seatType === 'vip' ? 1.7 : seat.seatType === 'premium' ? 1.25 : 1;
      const price = Math.round(Number(screening.basePriceTenge) * multiplier);
      totalTenge += price;
      await connection.query(
        `INSERT INTO booking_seats (booking_id, screening_id, seat_id, price_tenge)
         VALUES ($1,$2,$3,$4)`,
        [booking.id, screeningId, seat.id, price]
      );
    }
    await connection.query('COMMIT');
    publishScreeningAvailability(Number(screeningId));
    return { ...booking, checkoutToken, totalTenge, seatCount: seatIds.length };
  } catch (error) {
    await connection.query('ROLLBACK');
    if (error.code === '23505') throw new HttpError(409, 'Одно из мест уже заняли. Обновите схему зала и выберите другие места.');
    throw error;
  } finally {
    connection.release();
  }
}

export async function confirmDemoPayment(id, token, language = 'ru') {
  const connection = await pool.connect();
  try {
    await connection.query('BEGIN');
    const paid = await connection.query(
      `UPDATE bookings SET status='paid_demo', payment_method='demo', paid_at=NOW()
       WHERE id=$1 AND payment_token_hash=$2 AND status='pending' AND expires_at > NOW()
       RETURNING id, ticket_code AS "ticketCode", customer_name AS "customerName",
         customer_email AS "customerEmail", screening_id AS "screeningId"`,
      [id, hashToken(token)]
    );
    if (!paid.rowCount) {
      const current = await connection.query(
        `SELECT status, expires_at <= NOW() AS expired FROM bookings
         WHERE id=$1 AND payment_token_hash=$2`, [id, hashToken(token)]
      );
      if (!current.rowCount) throw new HttpError(404, 'Заказ не найден. Обновите страницу и выберите места заново.');
      throw new HttpError(409, current.rows[0].expired ? 'Время бронирования истекло. Выберите места еще раз.' : 'Заказ уже подтвержден.');
    }
    const details = await connection.query(
      `SELECT COALESCE(mt.title, m.title) AS "movieTitle", s.starts_at AS "startsAt", c.name AS "cinemaName",
         CASE $2 WHEN 'en' THEN 'Hall ' || substring(a.name from '[0-9]+')
           WHEN 'kk' THEN substring(a.name from '[0-9]+') || '-зал'
           ELSE a.name END AS "hallName",
         CASE $2 WHEN 'en' THEN 'Almaty' ELSE city.name END AS "cityName",
         jsonb_agg(jsonb_build_object('rowNumber', seat.row_number,
           'seatNumber', seat.seat_number, 'priceTenge', t.price_tenge)
           ORDER BY seat.row_number, seat.seat_number) AS seats,
         SUM(t.price_tenge)::int AS "totalTenge"
       FROM bookings b JOIN screenings s ON s.id=b.screening_id
       JOIN movies m ON m.id=s.movie_id JOIN auditoriums a ON a.id=s.auditorium_id
       JOIN cinemas c ON c.id=a.cinema_id JOIN cities city ON city.id=c.city_id
       JOIN booking_seats t ON t.booking_id=b.id JOIN seats seat ON seat.id=t.seat_id
       LEFT JOIN movie_translations mt ON mt.movie_id = m.id AND mt.language_code = $2
       WHERE b.id=$1
       GROUP BY mt.title,m.title,s.starts_at,c.name,a.name,city.name`,
      [id, language]
    );
    await connection.query('COMMIT');
    publishScreeningAvailability(Number(paid.rows[0].screeningId));
    return { ...paid.rows[0], ...details.rows[0], status: 'paid_demo' };
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  } finally {
    connection.release();
  }
}

export async function cancelDemoReservation(id, token) {
  const connection = await pool.connect();
  try {
    await connection.query('BEGIN');
    const removed = await connection.query(
      `DELETE FROM bookings WHERE id=$1 AND payment_token_hash=$2 AND status='pending'
       RETURNING id, screening_id AS "screeningId"`, [id, hashToken(token)]
    );
    if (!removed.rowCount) {
      const current = await connection.query(
        `SELECT status FROM bookings WHERE id=$1 AND payment_token_hash=$2`, [id, hashToken(token)]
      );
      if (!current.rowCount) throw new HttpError(404, 'Резерв заказа не найден.');
      throw new HttpError(409, 'Подтвержденный заказ нельзя отменить в демо-режиме.');
    }
    await connection.query('COMMIT');
    publishScreeningAvailability(Number(removed.rows[0].screeningId));
    return true;
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  } finally {
    connection.release();
  }
}

export async function listUserBookings(userId, language = 'ru') {
  const result = await pool.query(
    `SELECT b.id, b.ticket_code AS "ticketCode", b.status, b.created_at AS "createdAt",
       s.starts_at AS "startsAt", COALESCE(mt.title, m.title) AS "movieTitle", c.name AS "cinemaName",
       CASE $2 WHEN 'en' THEN 'Almaty' ELSE city.name END AS "cityName",
       CASE $2 WHEN 'en' THEN 'Hall ' || substring(a.name from '[0-9]+')
         WHEN 'kk' THEN substring(a.name from '[0-9]+') || '-зал'
         ELSE a.name END AS "hallName",
       COALESCE(jsonb_agg(jsonb_build_object('rowNumber', seat.row_number,
         'seatNumber', seat.seat_number, 'priceTenge', t.price_tenge)
         ORDER BY seat.row_number, seat.seat_number)
         FILTER (WHERE seat.id IS NOT NULL), '[]'::jsonb) AS seats,
       COALESCE(SUM(t.price_tenge), 0)::int AS "totalTenge"
     FROM bookings b JOIN screenings s ON s.id=b.screening_id
     JOIN movies m ON m.id=s.movie_id JOIN auditoriums a ON a.id=s.auditorium_id
     JOIN cinemas c ON c.id=a.cinema_id JOIN cities city ON city.id=c.city_id
     LEFT JOIN booking_seats t ON t.booking_id=b.id
     LEFT JOIN seats seat ON seat.id=t.seat_id
     LEFT JOIN movie_translations mt ON mt.movie_id = m.id AND mt.language_code = $2
     WHERE b.user_id=$1
     GROUP BY b.id,s.starts_at,mt.title,m.title,c.name,city.name,a.name
     ORDER BY b.created_at DESC LIMIT 50`, [userId, language]
  );
  return result.rows;
}
