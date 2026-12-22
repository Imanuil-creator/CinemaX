import { listCities, listCinemas } from '../models/cinemas.model.js';

export async function cities(req, res) {
  const language = ['ru', 'kk', 'en'].includes(req.query.lang) ? req.query.lang : 'ru';
  res.json({ cities: await listCities(language) });
}

export async function cinemas(req, res) {
  const language = ['ru', 'kk', 'en'].includes(req.query.lang) ? req.query.lang : 'ru';
  res.json({ cinemas: await listCinemas(language) });
}
