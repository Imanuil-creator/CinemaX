import Joi from 'joi';
import * as Movies from '../models/movies.model.js';
import { HttpError } from '../utils/http-error.js';

const movieSchema = Joi.object({
  slug: Joi.string().trim().lowercase().pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(90).required(),
  title: Joi.string().trim().min(1).max(160).required(),
  genre: Joi.string().trim().min(2).max(100).required(),
  ageRating: Joi.number().integer().valid(0, 6, 12, 16, 18).required(),
  durationMin: Joi.number().integer().min(30).max(300).required(),
  synopsis: Joi.string().trim().min(20).max(1600).required(),
  releaseDate: Joi.date().iso().required(),
  posterTheme: Joi.string().valid('aurora', 'desert', 'amber', 'mint', 'noir', 'violet').required(),
  isPremiere: Joi.boolean().required()
});
const idSchema = Joi.number().integer().positive().required();

function valid(schema, value) {
  const { error, value: clean } = schema.validate(value, { abortEarly: false, stripUnknown: true });
  if (error) throw new HttpError(400, 'Проверьте поля фильма.');
  return clean;
}

export async function list(req, res) {
  const language = ['ru', 'kk', 'en'].includes(req.query.lang) ? req.query.lang : 'ru';
  res.json({ movies: await Movies.listMovies(language) });
}

export async function detail(req, res) {
  const language = ['ru', 'kk', 'en'].includes(req.query.lang) ? req.query.lang : 'ru';
  const movie = await Movies.findMovieBySlug(req.params.slug, language);
  if (!movie) throw new HttpError(404, 'Фильм не найден.');
  res.json({ movie, screenings: await Movies.getMovieScreenings(movie.id, language) });
}

export async function adminList(req, res) {
  const language = ['ru', 'kk', 'en'].includes(req.query.lang) ? req.query.lang : 'ru';
  res.json({ movies: await Movies.listMovies(language) });
}

export async function create(req, res) {
  const movie = await Movies.createMovie(valid(movieSchema, req.body));
  res.status(201).json({ movie });
}

export async function update(req, res) {
  const id = valid(idSchema, Number(req.params.id));
  const movie = await Movies.updateMovie(id, valid(movieSchema, req.body));
  if (!movie) throw new HttpError(404, 'Фильм не найден.');
  res.json({ movie });
}

export async function remove(req, res) {
  const id = valid(idSchema, Number(req.params.id));
  if (!await Movies.archiveMovie(id)) throw new HttpError(404, 'Фильм не найден.');
  res.json({ message: 'Фильм скрыт из афиши.' });
}
