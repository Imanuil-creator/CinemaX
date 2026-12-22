import { pool } from '../db/pool.js';

export async function findScreening(id, language = 'ru') {
  const result = await pool.query(
    `SELECT s.id, s.starts_at AS "startsAt", s.base_price_tenge AS "basePriceTenge",
       m.id AS "movieId", m.slug AS "movieSlug", COALESCE(mt.title, m.title) AS "movieTitle",
       COALESCE(mt.genre, m.genre) AS genre, m.age_rating AS "ageRating", m.duration_min AS "durationMin",
       m.poster_theme AS "posterTheme", m.screen_format AS "screenFormat",
       a.id AS "auditoriumId",
       CASE $2 WHEN 'en' THEN 'Hall ' || substring(a.name from '[0-9]+')
         WHEN 'kk' THEN substring(a.name from '[0-9]+') || '-зал'
         ELSE a.name END AS "hallName",
       c.name AS "cinemaName",
       CASE $2 WHEN 'en' THEN CASE c.slug
         WHEN 'atlas' THEN '247a Rozybakiev Street, Atlas Mall, 2nd floor'
         ELSE '127 Makataev Street, Park Mall, 3rd floor' END
         WHEN 'kk' THEN CASE c.slug
         WHEN 'atlas' THEN 'Розыбакиев көшесі, 247а, Atlas СОСО, 2-қабат'
         ELSE 'Мақатаев көшесі, 127, Park СОСО, 3-қабат' END
         ELSE c.address END AS address,
       CASE $2 WHEN 'en' THEN 'Almaty' ELSE city.name END AS "cityName", city.slug AS "citySlug"
     FROM screenings s
     JOIN movies m ON m.id=s.movie_id
     JOIN auditoriums a ON a.id=s.auditorium_id
     JOIN cinemas c ON c.id=a.cinema_id
     JOIN cities city ON city.id=c.city_id
     LEFT JOIN movie_translations mt ON mt.movie_id = m.id AND mt.language_code = $2
     WHERE s.id=$1 AND s.starts_at > NOW() AND m.is_active=TRUE`,
    [id, language]
  );
  return result.rows[0] || null;
}

export async function listScreeningSeats(id) {
  const result = await pool.query(
    `SELECT seat.id, seat.row_number AS "rowNumber", seat.seat_number AS "seatNumber",
       seat.seat_type AS "seatType",
       CASE seat.seat_type
         WHEN 'vip' THEN ROUND(screen.base_price_tenge * 1.7)::int
         WHEN 'premium' THEN ROUND(screen.base_price_tenge * 1.25)::int
         ELSE screen.base_price_tenge
       END AS "priceTenge",
       EXISTS (
         SELECT 1
         FROM booking_seats ticket
         JOIN bookings b ON b.id=ticket.booking_id
         WHERE ticket.screening_id=screen.id
           AND ticket.seat_id=seat.id
           AND (b.status='paid_demo' OR (b.status='pending' AND b.expires_at > NOW()))
       ) AS occupied
     FROM screenings screen
     JOIN seats seat ON seat.auditorium_id=screen.auditorium_id
     WHERE screen.id=$1
     ORDER BY seat.row_number, seat.seat_number`,
    [id]
  );
  return result.rows;
}
