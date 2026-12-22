import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool } from '../src/db/pool.js';
import { movieTranslations } from './movie-translations.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const themeSet = new Set(['aurora', 'desert', 'amber', 'mint', 'noir', 'violet']);

const movieDefinitions = [
  {
    slug: 'tri-kota-dalnie-strany',
    title: 'Три кота. Дальние страны',
    genre: 'приключения, детский',
    age: 0,
    duration: 67,
    theme: 'amber',
    synopsis: 'Коржик, Карамелька и Компот исследуют Китай, Индию и Бразилию. Мультфильм-альманах с тремя новыми песнями'
  },
  {
    slug: 'billi-i-mir-magii',
    title: 'Билли и мир магии',
    genre: 'комедия, приключения, семейный',
    age: 6,
    duration: 105,
    theme: 'violet',
    synopsis: 'Неловкий подросток и его мама-перфекционистка узнают, что его особенности могут быть связаны с магическими способностями, которые изменят их жизнь и откроют доступ к скрытому волшебному миру.'
  },
  {
    slug: 'dune',
    title: 'Дюна',
    genre: 'фантастика, боевик, драма',
    age: 16,
    duration: 140,
    theme: 'desert',
    synopsis: 'Пол Атрейдес, ставший императором, сталкивается с последствиями своего восхождения к власти: политические заговоры и священная война, охватившая всю галактику, ставят под угрозу будущее, видения которого являются только ему.'
  },
  {
    slug: 'bumazhnyy-tigr',
    title: 'Бумажный тигр',
    genre: 'триллер, криминал',
    age: 18,
    duration: 115,
    theme: 'noir',
    synopsis: 'Братья ставят на кон семью в погоне за деньгами. Криминальная драма с Адамом Драйвером и Скарлетт Йоханссон'
  },
  {
    slug: 'zhestokaya-noch',
    title: 'Жестокая ночь 2',
    genre: 'боевик, комедия',
    age: 18,
    duration: 110,
    theme: 'noir',
    synopsis: 'Санта снова берётся за дело, но на этот раз сам оказывается далеко не в лучшей форме: лишённый магии, изгнанный с Северного полюса и разочарованный в Рождестве, он застревает в торговом центре Silver Bell Mall. Когда местных продавцов начинает терроризировать безжалостный гангстер, Санте приходится вспомнить, зачем он вообще когда-то надевал красный костюм.'
  },
  {
    slug: 'golodnye-igry',
    title: 'Голодные игры: Рассвет Жатвы',
    genre: 'фантастика, приключения',
    age: 16,
    duration: 150,
    theme: 'aurora',
    synopsis: 'Молодой Хеймитч Эбернети из 12-го дистрикта участвует в легендарных 50-х Голодных играх. Но шансов уцелеть у него немного — в последней раз трибут из его района побеждал на играх сорок лет назад.'
  },
  {
    slug: 'drimkvill',
    title: 'ДримКвил. Корпорация грез',
    genre: 'триллер, фантастика',
    age: 18,
    duration: 89,
    theme: 'mint',
    synopsis: 'Кэрол узнаёт, что семья полюбила андроида-двойника больше, чем её. Триллер в духе «Чёрного зеркала»'
  },
  {
    slug: 'ayaundar',
    title: 'Айаундар',
    genre: 'черная комедия',
    age: 18,
    duration: 77,
    theme: 'violet',
    synopsis: 'Небогатая семья работают в роскошном особняке немецкого миллионера Ганса. Когда хозяин неожиданно умирает, семья решает скрыть его смерть и остаться жить в доме, наслаждаясь роскошью, о которой раньше могла только мечтать. Но долго ли продлится их беззаботная жизнь, если подозрительный помощник Ганса начинает задавать неудобные вопросы?'
  },
  {
    slug: 'znakomstvo-s-fakerami',
    title: 'Знакомство с Факерами: новая глава',
    genre: 'комедия',
    age: 16,
    duration: 105,
    theme: 'amber',
    synopsis: 'Грег сам становится придирчивым свёкром, когда сын решает жениться. Возвращение франшизы с Беном Стиллером'
  },
  {
    slug: 'noyabr-63',
    title: 'Ноябрь 63',
    genre: 'триллер, биография, история',
    age: 18,
    duration: 120,
    theme: 'noir',
    synopsis: 'Кто убил Джона Кеннеди? Кто на самом деле спустил курок? Рассказ ещё одной версии самого обсуждаемого преступления в американской истории, о тайной роли чикагской мафии в событиях того рокового дня.'
  },
  {
    slug: 'vedmin-les',
    title: 'Ведьмин лес',
    genre: 'фэнтези, приключения',
    age: 12,
    duration: 130,
    theme: 'desert',
    synopsis: 'Прю отправляется в заколдованную чащу, чтобы найти брата.'
  },
  {
    slug: 'astral-inoy-mir',
    title: 'Астрал. Иной мир',
    genre: 'ужасы',
    age: 18,
    duration: 111,
    theme: 'violet',
    synopsis: 'Сита, мать-одиночка, и ее дочь Гендис испытывают мистический ужас после того, как их автобус ломается на трассе Алас-Робан.'
  }
];

// Формат каждого фильма. Он не зависит от зала.
const screenFormatByMovie = new Map([
  ['tri-kota-dalnie-strany', '2D'],
  ['billi-i-mir-magii', '2D'],
  ['dune', '3D'],
  ['bumazhnyy-tigr', '2D'],
  ['zhestokaya-noch', '2D'],
  ['golodnye-igry', '2D'],
  ['drimkvill', '2D'],
  ['ayaundar', '2D'],
  ['znakomstvo-s-fakerami', '2D'],
  ['noyabr-63', '2D'],
  ['vedmin-les', '3D'],
  ['astral-inoy-mir', '2D']
]);

const knownMovieSlugs = new Set(movieDefinitions.map((movie) => movie.slug));

for (const movie of movieDefinitions) {
  const screenFormat = screenFormatByMovie.get(movie.slug);

  if (!['2D', '3D'].includes(screenFormat)) {
    throw new Error(`Укажи формат 2D или 3D для фильма: ${movie.slug}`);
  }
}

const unknownFormatSlugs = [...screenFormatByMovie.keys()].filter(
  (slug) => !knownMovieSlugs.has(slug)
);

if (unknownFormatSlugs.length > 0) {
  throw new Error(`Неизвестные slug в настройке формата: ${unknownFormatSlugs.join(', ')}`);
}

const premiereSlugs = new Set([
  'dune',
  'znakomstvo-s-fakerami',
  'vedmin-les',
  'astral-inoy-mir'
]);

const unknownPremiereSlugs = [...premiereSlugs].filter(
  (slug) => !knownMovieSlugs.has(slug)
);

if (unknownPremiereSlugs.length > 0) {
  throw new Error(`Unknown premiere movie slug(s): ${unknownPremiereSlugs.join(', ')}`);
}

const movies = movieDefinitions.map((movie) => ({
  ...movie,
  days: -1,
  premiere: premiereSlugs.has(movie.slug)
}));

const movieSlugs = movieDefinitions.map((movie) => movie.slug);

const cities = [
  { slug: 'almaty', name: 'Алматы' }
];

const cinemaSeed = [
  {
    slug: 'atlas',
    city: 'almaty',
    name: 'CinemaX Atlas',
    address: 'ул. Розыбакиева, 247а, ТРЦ Atlas, 2 этаж'
  },
  {
    slug: 'park',
    city: 'almaty',
    name: 'CinemaX Park',
    address: 'ул. Макатаева, 127, ТРЦ Park, 3 этаж'
  }
];

const cinemaSlugs = cinemaSeed.map((cinema) => cinema.slug);
const auditoriumNames = ['Зал 1', 'Зал 2'];

// Это формат оборудования зала, отдельный от формата фильма.
const hallFormatByNumber = {
  1: '2D',
  2: '3D'
};

// Ручной порядок показов. Повтор slug означает второй показ фильма.
const hallMovieOrder = {
  1: [
    'tri-kota-dalnie-strany',
    'billi-i-mir-magii',
    'dune',
    'bumazhnyy-tigr',
    'zhestokaya-noch',
    'golodnye-igry',
    'dune'
  ],
  2: [
    'drimkvill',
    'ayaundar',
    'astral-inoy-mir',
    'noyabr-63',
    'vedmin-les',
    'znakomstvo-s-fakerami',
    'astral-inoy-mir'
  ]
};

for (const slugs of Object.values(hallMovieOrder)) {
  for (const slug of slugs) {
    if (!knownMovieSlugs.has(slug)) {
      throw new Error(`Неизвестный фильм в расписании: ${slug}`);
    }
  }
}

const scheduledMovieSlugs = new Set(Object.values(hallMovieOrder).flat());
const unscheduledMovies = movieDefinitions
  .filter((movie) => !scheduledMovieSlugs.has(movie.slug))
  .map((movie) => movie.slug);

if (unscheduledMovies.length > 0) {
  throw new Error(`Нет расписания для фильмов: ${unscheduledMovies.join(', ')}`);
}

const durationBySlug = new Map(
  movieDefinitions.map((movie) => [movie.slug, movie.duration])
);

function minutesToTime(totalMinutes) {
  const minuteOfDay = totalMinutes % (24 * 60);
  const hours = Math.floor(minuteOfDay / 60);
  const minutes = minuteOfDay % 60;

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function scheduleForDay(dayNumber) {
  return Object.entries(hallMovieOrder).flatMap(([hallNumber, sequence]) => {
    const order = dayNumber < sequence.length
      ? sequence
      : [...sequence].reverse();

    const shift = dayNumber % sequence.length;
    const rotated = [...order.slice(shift), ...order.slice(0, shift)];
    let currentMinute = 10 * 60;

    return rotated.map((movieSlug) => {
      const slot = {
        hallNumber: Number(hallNumber),
        movieSlug,
        dayOffset: Math.floor(currentMinute / (24 * 60)),
        time: minutesToTime(currentMinute)
      };

      currentMinute += durationBySlug.get(movieSlug) + 15;
      return slot;
    });
  });
}

function almatyDate(offset) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Almaty',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const get = (type) => parts.find((part) => part.type === type).value;
  const date = new Date(`${get('year')}-${get('month')}-${get('day')}T12:00:00Z`);

  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

async function seed(connection) {
  const cityIds = new Map();

  for (const city of cities) {
    const result = await connection.query(
      `INSERT INTO cities (slug, name) VALUES ($1, $2)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [city.slug, city.name]
    );

    cityIds.set(city.slug, result.rows[0].id);
  }

  const halls = [];

  for (const cinema of cinemaSeed) {
    const result = await connection.query(
      `INSERT INTO cinemas (city_id, slug, name, address) VALUES ($1, $2, $3, $4)
       ON CONFLICT (slug) DO UPDATE SET city_id = EXCLUDED.city_id, name = EXCLUDED.name,
         address = EXCLUDED.address RETURNING id`,
      [cityIds.get(cinema.city), cinema.slug, cinema.name, cinema.address]
    );

    for (const hallName of auditoriumNames) {
      const hallNumber = Number(hallName.slice(-1));
      const hallFormat = hallFormatByNumber[hallNumber];

      if (!hallFormat) {
        throw new Error(`Не задан физический формат для ${hallName}`);
      }

      const hall = await connection.query(
        `INSERT INTO auditoriums (cinema_id, name, screen_format) VALUES ($1, $2, $3)
         ON CONFLICT (cinema_id, name) DO UPDATE SET screen_format = EXCLUDED.screen_format
         RETURNING id`,
        [result.rows[0].id, hallName, hallFormat]
      );

      halls.push({
        id: hall.rows[0].id,
        cinemaSlug: cinema.slug,
        hallNumber
      });

      await connection.query(
        `INSERT INTO seats (auditorium_id, row_number, seat_number, seat_type)
         SELECT $1, seat_rows.row_no, seat_numbers.seat_no,
           CASE
             WHEN seat_rows.row_no = 7 THEN 'vip'
             WHEN seat_rows.row_no = 6 THEN 'premium'
             ELSE 'standard'
           END
         FROM generate_series(1, 7) AS seat_rows(row_no)
         CROSS JOIN LATERAL generate_series(
           1,
           CASE WHEN seat_rows.row_no >= 6 THEN 8 ELSE 10 END
         ) AS seat_numbers(seat_no)
         ON CONFLICT (auditorium_id, row_number, seat_number) DO NOTHING`,
        [hall.rows[0].id]
      );
    }
  }

  const movieRows = [];

  for (const movie of movies) {
    if (!themeSet.has(movie.theme)) {
      throw new Error(`Unknown poster theme: ${movie.theme}`);
    }

    const result = await connection.query(
      `INSERT INTO movies
       (slug, title, genre, age_rating, duration_min, synopsis, release_date,
        poster_theme, is_premiere, screen_format)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (slug) DO UPDATE SET
         title = EXCLUDED.title,
         genre = EXCLUDED.genre,
         age_rating = EXCLUDED.age_rating,
         duration_min = EXCLUDED.duration_min,
         synopsis = EXCLUDED.synopsis,
         release_date = EXCLUDED.release_date,
         poster_theme = EXCLUDED.poster_theme,
         is_premiere = EXCLUDED.is_premiere,
         screen_format = EXCLUDED.screen_format,
         is_active = TRUE
       RETURNING id`,
      [
        movie.slug,
        movie.title,
        movie.genre,
        movie.age,
        movie.duration,
        movie.synopsis,
        almatyDate(movie.days),
        movie.theme,
        movie.premiere,
        screenFormatByMovie.get(movie.slug)
      ]
    );

    movieRows.push({ ...movie, id: result.rows[0].id });

    const translations = {
      ru: { title: movie.title, genre: movie.genre, synopsis: movie.synopsis },
      ...movieTranslations[movie.slug]
    };
    for (const [languageCode, translation] of Object.entries(translations)) {
      await connection.query(
        `INSERT INTO movie_translations (movie_id, language_code, title, genre, synopsis)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (movie_id, language_code) DO UPDATE SET
           title = EXCLUDED.title, genre = EXCLUDED.genre, synopsis = EXCLUDED.synopsis`,
        [result.rows[0].id, languageCode, translation.title, translation.genre, translation.synopsis]
      );
    }
  }

  const obsoleteScreenings = `
    SELECT s.id
    FROM screenings s
    JOIN movies m ON m.id = s.movie_id
    JOIN auditoriums a ON a.id = s.auditorium_id
    JOIN cinemas c ON c.id = a.cinema_id
    WHERE NOT (m.slug = ANY($1::text[]))
       OR NOT (c.slug = ANY($2::text[]))
       OR NOT (a.name = ANY($3::text[]))
  `;

  const cleanupValues = [movieSlugs, cinemaSlugs, auditoriumNames];

  await connection.query(
    `DELETE FROM booking_seats WHERE screening_id IN (${obsoleteScreenings})`,
    cleanupValues
  );
  await connection.query(
    `DELETE FROM bookings WHERE screening_id IN (${obsoleteScreenings})`,
    cleanupValues
  );
  await connection.query(
    `DELETE FROM screenings WHERE id IN (${obsoleteScreenings})`,
    cleanupValues
  );
  await connection.query(
    `DELETE FROM movies WHERE NOT (slug = ANY($1::text[]))`,
    [movieSlugs]
  );
  await connection.query(
    `DELETE FROM auditoriums
     WHERE cinema_id IN (SELECT id FROM cinemas WHERE slug = ANY($1::text[]))
       AND NOT (name = ANY($2::text[]))`,
    [cinemaSlugs, auditoriumNames]
  );
  await connection.query(
    `DELETE FROM cinemas WHERE NOT (slug = ANY($1::text[]))`,
    [cinemaSlugs]
  );
  await connection.query(
    `DELETE FROM cities WHERE slug <> 'almaty'`
  );

  const moviesBySlug = new Map(movieRows.map((movie) => [movie.slug, movie]));

  for (let day = 0; day < 7; day += 1) {
    const schedule = scheduleForDay(day);

    for (const cinema of cinemaSeed) {
      for (const [slotIndex, slot] of schedule.entries()) {
        const movie = moviesBySlug.get(slot.movieSlug);
        const hall = halls.find(
          (entry) =>
            entry.cinemaSlug === cinema.slug &&
            entry.hallNumber === slot.hallNumber
        );
        const startsAt =
          `${almatyDate(day + slot.dayOffset)}T${slot.time}:00+05:00`;

        await connection.query(
          `INSERT INTO screenings (movie_id, auditorium_id, starts_at, base_price_tenge)
           VALUES ($1, $2, $3::timestamptz, $4)
           ON CONFLICT (movie_id, auditorium_id, starts_at) DO UPDATE
             SET base_price_tenge = EXCLUDED.base_price_tenge`,
          [movie.id, hall.id, startsAt, 3500 + (slotIndex % 3) * 250]
        );
      }
    }
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (adminEmail || adminPassword) {
    if (!adminEmail || !adminPassword || adminPassword.length < 12) {
      throw new Error('Для ADMIN_EMAIL нужен ADMIN_PASSWORD длиной не менее 12 символов.');
    }

    const hash = await bcrypt.hash(adminPassword, 12);

    await connection.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ('Администратор CinemaX', $1, $2, 'admin')
       ON CONFLICT (email) DO UPDATE
         SET password_hash = EXCLUDED.password_hash, role = 'admin'`,
      [adminEmail, hash]
    );
  }
}

try {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      'Не задан DATABASE_URL. Скопируйте .env.example в .env и заполните подключение к PostgreSQL.'
    );
  }

  const schema = await readFile(path.join(here, 'schema.sql'), 'utf8');
  await pool.query(schema);

  // Добавляет колонку и в базу, созданную по старой версии schema.sql.
  await pool.query(
    `ALTER TABLE movies
     ADD COLUMN IF NOT EXISTS screen_format VARCHAR(20) NOT NULL DEFAULT '2D'
     CHECK (screen_format IN ('2D', '3D'))`
  );

  const connection = await pool.connect();

  try {
    await connection.query('BEGIN');
    await seed(connection);
    await connection.query('COMMIT');
    console.log('CinemaX: схема и расписание Алматы обновлены.');
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  } finally {
    connection.release();
  }
} catch (error) {
  console.error(`Не удалось подготовить базу: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
