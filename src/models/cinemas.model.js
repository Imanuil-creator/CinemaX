import { pool } from '../db/pool.js';

export async function listCities(language = 'ru') {
  const result = await pool.query(
    `SELECT slug, CASE $1 WHEN 'en' THEN 'Almaty' ELSE name END AS name
     FROM cities WHERE slug = 'almaty' ORDER BY name`, [language]
  );
  return result.rows;
}

export async function listCinemas(language = 'ru') {
  const result = await pool.query(
    `SELECT c.id, c.slug, c.name,
       CASE $1 WHEN 'en' THEN CASE c.slug
         WHEN 'atlas' THEN '247a Rozybakiev Street, Atlas Mall, 2nd floor'
         ELSE '127 Makataev Street, Park Mall, 3rd floor' END
         WHEN 'kk' THEN CASE c.slug
         WHEN 'atlas' THEN 'Розыбакиев көшесі, 247а, Atlas СОСО, 2-қабат'
         ELSE 'Мақатаев көшесі, 127, Park СОСО, 3-қабат' END
         ELSE c.address END AS address,
       city.slug AS "citySlug", CASE $1 WHEN 'en' THEN 'Almaty' ELSE city.name END AS "cityName",
       COUNT(DISTINCT a.id)::int AS "hallCount"
     FROM cinemas c JOIN cities city ON city.id = c.city_id
     LEFT JOIN auditoriums a ON a.cinema_id = c.id
     WHERE city.slug = 'almaty'
     GROUP BY c.id, city.slug, city.name ORDER BY city.name, c.name`, [language]
  );
  return result.rows;
}
