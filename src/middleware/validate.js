import { HttpError } from '../utils/http-error.js';

export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });
    if (error) {
      const details = error.details.map((item) => item.message);
      return next(new HttpError(400, 'Проверьте заполнение формы.', details));
    }
    req[source] = value;
    next();
  };
}
