-- Подбор сеансов по городу с фильмом, кинотеатром, залом и временем (JOIN).
SELECT m.title, city.name AS city, c.name AS cinema, a.name AS auditorium,
       s.starts_at, s.base_price_tenge
FROM screenings s
JOIN movies m ON m.id = s.movie_id
JOIN auditoriums a ON a.id = s.auditorium_id
JOIN cinemas c ON c.id = a.cinema_id
JOIN cities city ON city.id = c.city_id
WHERE city.slug = 'almaty' AND s.starts_at >= NOW()
ORDER BY s.starts_at;

-- Количество залов и мест по кинотеатрам (LEFT JOIN, COUNT, GROUP BY).
SELECT c.name, city.name AS city,
       COUNT(DISTINCT a.id) AS auditorium_count,
       COUNT(seat.id) AS seat_count
FROM cinemas c
JOIN cities city ON city.id = c.city_id
LEFT JOIN auditoriums a ON a.cinema_id = c.id
LEFT JOIN seats seat ON seat.auditorium_id = a.id
GROUP BY c.id, city.id
ORDER BY city.name, c.name;

-- Демонстрационная выручка по фильмам (SUM); реальные списания отсутствуют.
SELECT m.title, COUNT(DISTINCT b.id) AS demo_orders,
       COALESCE(SUM(ticket.price_tenge), 0) AS demo_order_total_tenge
FROM movies m
LEFT JOIN screenings s ON s.movie_id = m.id
LEFT JOIN bookings b ON b.screening_id = s.id AND b.status = 'paid_demo'
LEFT JOIN booking_seats ticket ON ticket.booking_id = b.id
GROUP BY m.id
ORDER BY demo_order_total_tenge DESC;
