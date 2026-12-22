import { pool } from '../db/pool.js';

export async function findUserByEmail(email) {
  const result = await pool.query(
    `SELECT id, full_name AS "fullName", email, password_hash AS "passwordHash", role
     FROM users WHERE email = $1`, [email]
  );
  return result.rows[0] || null;
}

export async function createUser({ fullName, email, passwordHash }) {
  const result = await pool.query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, full_name AS "fullName", email, role`,
    [fullName, email, passwordHash]
  );
  return result.rows[0];
}

export async function getUserById(id) {
  const result = await pool.query(
    `SELECT id, full_name AS "fullName", email, role FROM users WHERE id = $1`, [id]
  );
  return result.rows[0] || null;
}
