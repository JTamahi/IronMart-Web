const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db/pool");
const { HttpError } = require("../utils/httpError");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function register(req, res) {
  const body = req.body ?? {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";

  if (!name || !email || !password) {
    throw new HttpError(400, "Заполните имя, email и пароль");
  }

  if (name.length > 100 || email.length > 255 || phone.length > 30) {
    throw new HttpError(400, "Слишком длинное значение в одном из полей");
  }

  if (!EMAIL_PATTERN.test(email)) {
    throw new HttpError(400, "Некорректный email");
  }

  if (password.length < 6) {
    throw new HttpError(400, "Пароль должен содержать минимум 6 символов");
  }

  const existing = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [email]
  );

  if (existing.rows.length > 0) {
    throw new HttpError(409, "Пользователь с таким email уже существует");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'USER')
       RETURNING id, name, email, phone, role`,
      [name, email, phone || null, passwordHash]
    );

    res.status(201).json({
      message: "Регистрация выполнена",
      user: rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      throw new HttpError(409, "Пользователь с таким email уже существует");
    }
    throw error;
  }
}

async function login(req, res) {
  const body = req.body ?? {};
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    throw new HttpError(400, "Введите email и пароль");
  }

  const { rows } = await pool.query(
    `SELECT id, name, email, phone, role, password_hash
     FROM users
     WHERE email = $1`,
    [email]
  );

  const user = rows[0];
  const isValid = user
    ? await bcrypt.compare(password, user.password_hash)
    : false;

  if (!isValid) {
    throw new HttpError(401, "Неверный email или пароль");
  }

  if (!process.env.JWT_SECRET) {
    throw new HttpError(500, "На сервере не задан JWT_SECRET");
  }

  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "2h" }
  );

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  });
}

async function me(req, res) {
  const { rows } = await pool.query(
    "SELECT id, name, email, phone, role FROM users WHERE id = $1",
    [req.user.id]
  );

  if (!rows[0]) {
    throw new HttpError(404, "Пользователь не найден");
  }

  res.json(rows[0]);
}

module.exports = { register, login, me };