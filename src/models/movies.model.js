import { pool } from '../db/pool.js';

const movieColumns = `m.id, m.slug, COALESCE(mt.title, m.title) AS title,
  m.title AS "sourceTitle", m.genre AS "sourceGenre", m.synopsis AS "sourceSynopsis",
  COALESCE(mt.genre, m.genre) AS genre, m.age_rating AS "ageRating",
  m.duration_min AS "durationMin", COALESCE(mt.synopsis, m.synopsis) AS synopsis,
  m.release_date AS "releaseDate",
  m.poster_theme AS "posterTheme", m.is_premiere AS "isPremiere",
  m.screen_format AS "screenFormat"`;

const movieReturning = `id, slug, title, genre, age_rating AS "ageRating",
  duration_min AS "durationMin", synopsis, release_date AS "releaseDate",
  poster_theme AS "posterTheme", is_premiere AS "isPremiere",
  screen_format AS "screenFormat"`;

export async function listMovies(language = 'ru') {
  const result = await pool.query(
    `SELECT ${movieColumns} FROM movies m
     LEFT JOIN movie_translations mt ON mt.movie_id = m.id AND mt.language_code = $1
     WHERE m.is_active = TRUE
     ORDER BY m.is_premiere DESC, m.release_date DESC, COALESCE(mt.title, m.title)`,
    [language]
  );
  return result.rows;
}

export async function findMovieBySlug(slug, language = 'ru') {
  const result = await pool.query(
    `SELECT ${movieColumns} FROM movies m
     LEFT JOIN movie_translations mt ON mt.movie_id = m.id AND mt.language_code = $2
     WHERE m.slug = $1 AND m.is_active = TRUE`,
    [slug, language]
  );
  return result.rows[0] || null;
}

export async function getMovieScreenings(movieId, language = 'ru') {
  const result = await pool.query(
    `WITH daily_screenings AS (
       SELECT s.id, s.starts_at AS "startsAt", s.base_price_tenge AS "basePriceTenge",
         CASE $2 WHEN 'en' THEN 'Hall ' || substring(a.name from '[0-9]+')
           WHEN 'kk' THEN substring(a.name from '[0-9]+') || '-зал'
           ELSE a.name END AS "hallName", m.screen_format AS "screenFormat",
         c.id AS "cinemaId", c.slug AS "cinemaSlug", c.name AS "cinemaName",
         CASE $2 WHEN 'en' THEN CASE c.slug
           WHEN 'atlas' THEN '247a Rozybakiev Street, Atlas Mall, 2nd floor'
           ELSE '127 Makataev Street, Park Mall, 3rd floor' END
           WHEN 'kk' THEN CASE c.slug
           WHEN 'atlas' THEN 'Розыбакиев көшесі, 247а, Atlas СОСО, 2-қабат'
           ELSE 'Мақатаев көшесі, 127, Park СОСО, 3-қабат' END
           ELSE c.address END AS address,
         city.slug AS "citySlug",
         CASE $2 WHEN 'en' THEN 'Almaty' ELSE city.name END AS "cityName",
         ROW_NUMBER() OVER (
           PARTITION BY a.id, (s.starts_at AT TIME ZONE 'Asia/Almaty')::date
           ORDER BY s.starts_at
         ) AS "dailyOrder"
       FROM screenings s
       JOIN movies m ON m.id = s.movie_id
       JOIN auditoriums a ON a.id = s.auditorium_id
       JOIN cinemas c ON c.id = a.cinema_id
       JOIN cities city ON city.id = c.city_id
       WHERE s.movie_id = $1 AND city.slug = 'almaty' AND m.is_active = TRUE
     )
     SELECT id, "startsAt", "basePriceTenge", "hallName", "screenFormat",
       "cinemaId", "cinemaSlug", "cinemaName", address, "citySlug", "cityName",
       "dailyOrder" > 1 AS "isRepeat"
     FROM daily_screenings
     WHERE "startsAt" >= NOW()
     ORDER BY "startsAt", "cinemaName"`,
    [movieId, language]
  );
  return result.rows;
}

export async function createMovie(movie) {
  const result = await pool.query(
    `INSERT INTO movies
       (slug, title, genre, age_rating, duration_min, synopsis, release_date, poster_theme, is_premiere)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     RETURNING ${movieReturning}`,
    [
      movie.slug, movie.title, movie.genre, movie.ageRating, movie.durationMin,
      movie.synopsis, movie.releaseDate, movie.posterTheme, movie.isPremiere
    ]
  );
  return result.rows[0];
}

export async function updateMovie(id, movie) {
  const result = await pool.query(
    `UPDATE movies SET
       slug=$2, title=$3, genre=$4, age_rating=$5, duration_min=$6,
       synopsis=$7, release_date=$8, poster_theme=$9, is_premiere=$10, is_active=TRUE
     WHERE id=$1
     RETURNING ${movieReturning}`,
    [
      id, movie.slug, movie.title, movie.genre, movie.ageRating, movie.durationMin,
      movie.synopsis, movie.releaseDate, movie.posterTheme, movie.isPremiere
    ]
  );
  return result.rows[0] || null;
}

export async function archiveMovie(id) {
  const result = await pool.query(
    `UPDATE movies SET is_active=FALSE WHERE id=$1 RETURNING id`,
    [id]
  );
  return Boolean(result.rowCount);
}
