const express = require("express");
const pool = require("../db/pool");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get("/products", async (req, res) => {
  try {
    const result = await pool.query(
      `
        SELECT
          p.id,
          p.name,
          p.description,
          p.price_minor AS "priceMinor",
          p.stock,
          p.unit,
          p.is_active AS "isActive",
          c.id AS "categoryId",
          c.name AS category
        FROM products p
        JOIN categories c ON c.id = p.category_id
        ORDER BY p.id
      `
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Admin products error:", error);

    res.status(500).json({
      message: "Не удалось получить товары",
    });
  }
});

router.get("/check", (req, res) => {
  res.json({
    message: "Доступ разрешён: пользователь ADMIN",
    user: req.user,
  });
});

router.patch("/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { isActive } = req.body ?? {};

  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({
      message: "Некорректный ID товара",
    });
  }

  if (typeof isActive !== "boolean") {
    return res.status(400).json({
      message: "Поле isActive должно быть true или false",
    });
  }

  try {
    const { rows } = await pool.query(
      `UPDATE products
       SET is_active = $1
       WHERE id = $2
       RETURNING id, is_active AS "isActive"`,
      [isActive, id]
    );

    if (!rows[0]) {
      return res.status(404).json({
        message: "Товар не найден",
      });
    }

    return res.json(rows[0]);
  } catch (error) {
    console.error("Admin product update error:", error);
    return res.status(500).json({
      message: "Не удалось изменить видимость товара",
    });
  }
});

router.post("/products", async (req, res) => {
  const body = req.body ?? {};

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const unit = typeof body.unit === "string" ? body.unit.trim() : "";
  const priceMinor = Number(body.priceMinor);
  const stock = Number(body.stock);
  const categoryId = body.categoryId ? Number(body.categoryId) : 1;

  if (!name || name.length > 200) {
    return res.status(400).json({
      message: "Введите название товара длиной до 200 символов",
    });
  }

  if (!unit || unit.length > 50) {
    return res.status(400).json({
      message: "Введите единицу измерения длиной до 50 символов",
    });
  }

  if (!Number.isInteger(priceMinor) || priceMinor < 0) {
    return res.status(400).json({
      message: "Цена должна быть целым числом не меньше 0",
    });
  }

  if (!Number.isInteger(stock) || stock < 0) {
    return res.status(400).json({
      message: "Остаток должен быть целым числом не меньше 0",
    });
  }

  if (!Number.isInteger(categoryId) || categoryId < 1) {
    return res.status(400).json({
      message: "Некорректная категория",
    });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO products
        (category_id, name, price_minor, stock, unit, is_active)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       RETURNING
         id,
         name,
         price_minor AS "priceMinor",
         stock,
         unit,
         is_active AS "isActive",
         category_id AS "categoryId"`,
      [categoryId, name, priceMinor, stock, unit]
    );

    return res.status(201).json(rows[0]);
  } catch (error) {
    console.error("Admin product create error:", error);

    if (error.code === "23503") {
      return res.status(400).json({
        message: "Категория не найдена",
      });
    }

    return res.status(500).json({
      message: "Не удалось добавить товар",
    });
  }
});

module.exports = router;