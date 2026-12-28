CREATE TABLE IF NOT EXISTS cities (
  id BIGSERIAL PRIMARY KEY,
  slug VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL UNIQUE,
  timezone VARCHAR(80) NOT NULL DEFAULT 'Asia/Almaty'
);

CREATE TABLE IF NOT EXISTS cinemas (
  id BIGSERIAL PRIMARY KEY,
  city_id BIGINT NOT NULL REFERENCES cities(id) ON DELETE RESTRICT,
  slug VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  address VARCHAR(240) NOT NULL,
  UNIQUE (id, city_id)
);

CREATE TABLE IF NOT EXISTS auditoriums (
  id BIGSERIAL PRIMARY KEY,
  cinema_id BIGINT NOT NULL REFERENCES cinemas(id) ON DELETE CASCADE,
  name VARCHAR(60) NOT NULL,
  screen_format VARCHAR(20) NOT NULL DEFAULT '2D'
    CHECK (screen_format IN ('2D', '3D', 'IMAX')),
  UNIQUE (cinema_id, name),
  UNIQUE (id, cinema_id)
);

CREATE TABLE IF NOT EXISTS seats (
  id BIGSERIAL PRIMARY KEY,
  auditorium_id BIGINT NOT NULL REFERENCES auditoriums(id) ON DELETE CASCADE,
  row_number SMALLINT NOT NULL CHECK (row_number > 0),
  seat_number SMALLINT NOT NULL CHECK (seat_number > 0),
  seat_type VARCHAR(16) NOT NULL DEFAULT 'standard'
    CHECK (seat_type IN ('standard', 'premium', 'vip')),
  UNIQUE (auditorium_id, row_number, seat_number),
  UNIQUE (id, auditorium_id)
);

CREATE TABLE IF NOT EXISTS movies (
  id BIGSERIAL PRIMARY KEY,
  slug VARCHAR(90) NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL,
  genre VARCHAR(100) NOT NULL,
  age_rating SMALLINT NOT NULL CHECK (age_rating IN (0, 6, 12, 16, 18)),
  duration_min SMALLINT NOT NULL CHECK (duration_min BETWEEN 30 AND 300),
  synopsis TEXT NOT NULL,
  release_date DATE NOT NULL,
  poster_theme VARCHAR(24) NOT NULL DEFAULT 'aurora'
    CHECK (poster_theme IN ('aurora', 'desert', 'amber', 'mint', 'noir', 'violet')),
  is_premiere BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS movie_translations (
  movie_id BIGINT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  language_code VARCHAR(2) NOT NULL CHECK (language_code IN ('ru', 'kk', 'en')),
  title VARCHAR(160) NOT NULL,
  genre VARCHAR(100) NOT NULL,
  synopsis TEXT NOT NULL,
  PRIMARY KEY (movie_id, language_code)
);

CREATE TABLE IF NOT EXISTS screenings (
  id BIGSERIAL PRIMARY KEY,
  movie_id BIGINT NOT NULL REFERENCES movies(id) ON DELETE RESTRICT,
  auditorium_id BIGINT NOT NULL REFERENCES auditoriums(id) ON DELETE RESTRICT,
  starts_at TIMESTAMPTZ NOT NULL,
  base_price_tenge INTEGER NOT NULL CHECK (base_price_tenge >= 0),
  UNIQUE (movie_id, auditorium_id, starts_at),
  UNIQUE (id, auditorium_id)
);

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  full_name VARCHAR(80) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role VARCHAR(12) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id BIGSERIAL PRIMARY KEY,
  screening_id BIGINT NOT NULL,
  user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
  customer_name VARCHAR(80) NOT NULL,
  customer_email VARCHAR(254) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid_demo', 'cancelled')),
  ticket_code VARCHAR(24) NOT NULL UNIQUE,
  payment_token_hash CHAR(64) NOT NULL,
  payment_method VARCHAR(12) CHECK (payment_method IS NULL OR payment_method = 'demo'),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '15 minutes'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMPTZ,
  FOREIGN KEY (screening_id) REFERENCES screenings(id) ON DELETE RESTRICT,
  UNIQUE (id, screening_id)
);

CREATE TABLE IF NOT EXISTS booking_seats (
  booking_id BIGINT NOT NULL,
  screening_id BIGINT NOT NULL,
  seat_id BIGINT NOT NULL,
  price_tenge INTEGER NOT NULL CHECK (price_tenge >= 0),
  PRIMARY KEY (screening_id, seat_id),
  UNIQUE (booking_id, seat_id),
  FOREIGN KEY (booking_id, screening_id)
    REFERENCES bookings(id, screening_id) ON DELETE CASCADE,
  FOREIGN KEY (screening_id) REFERENCES screenings(id) ON DELETE RESTRICT,
  FOREIGN KEY (seat_id) REFERENCES seats(id) ON DELETE RESTRICT
);


CREATE OR REPLACE FUNCTION cinemax_validate_seat_hall()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  screening_hall BIGINT;
  seat_hall BIGINT;
BEGIN
  SELECT auditorium_id INTO screening_hall FROM screenings WHERE id = NEW.screening_id;
  SELECT auditorium_id INTO seat_hall FROM seats WHERE id = NEW.seat_id;
  IF screening_hall IS NULL OR seat_hall IS NULL OR screening_hall <> seat_hall THEN
    RAISE EXCEPTION 'Seat does not belong to the screening auditorium'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS booking_seats_validate_hall ON booking_seats;
CREATE TRIGGER booking_seats_validate_hall
  BEFORE INSERT OR UPDATE ON booking_seats
  FOR EACH ROW EXECUTE FUNCTION cinemax_validate_seat_hall();

CREATE INDEX IF NOT EXISTS idx_cinemas_city_id ON cinemas(city_id);
CREATE INDEX IF NOT EXISTS idx_screenings_movie_starts ON screenings(movie_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_screenings_auditorium_starts ON screenings(auditorium_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_bookings_user_created ON bookings(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_booking_seats_screening ON booking_seats(screening_id);
