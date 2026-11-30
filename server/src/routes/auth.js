const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db/pool");

const router = express.Router();

router.post("/register", async (req, res) => {
 const body = req.body ?? {};
const name = typeof body.name === "string" ? body.name.trim() : "";
const email =
  typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
const password = typeof body.password === "string" ? body.password : "";
const phone = typeof body.phone === "string" ? body.phone.trim() : "";

  if (!name || !email || !password) {
    return res.status(400).json({
      message: "Заполните имя, email и пароль",
    });
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(email)) {
    return res.status(400).json({
      message: "Некорректный email",
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      message: "Пароль должен содержать минимум 6 символов",
    });
  }

  try {
    const existing = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        message: "Пользователь с таким email уже существует",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `
        INSERT INTO users (name, email, phone, password_hash, role)
        VALUES ($1, $2, $3, $4, 'USER')
        RETURNING id, name, email, phone, role
      `,
      [name, email, phone || null, passwordHash]
    );

    res.status(201).json({
      message: "Регистрация выполнена",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Register error:", error);

    res.status(500).json({
      message: "Не удалось зарегистрировать пользователя",
    });
  }
});

router.post("/login", async (req, res) => {
  const body = req.body ?? {};
const email =
  typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return res.status(400).json({
      message: "Введите email и пароль",
    });
  }

  try {
    const result = await pool.query(
      "SELECT id, name, email, phone, role, password_hash FROM users WHERE email = $1",
      [email]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({
        message: "Неверный email или пароль",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Неверный email или пароль",
      });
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
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Не удалось войти",
    });
  }
});

const { requireAuth } = require("../middleware/auth");

router.get("/me", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `
        SELECT
          id,
          name,
          email,
          phone,
          role
        FROM users
        WHERE id = $1
      `,
      [req.user.id]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(404).json({
        message: "Пользователь не найден",
      });
    }

    res.json(user);
  } catch (error) {
    console.error("Profile error:", error);

    res.status(500).json({
      message: "Не удалось получить профиль",
    });
  }
});

module.exports = router;