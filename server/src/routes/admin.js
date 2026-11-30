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

module.exports = router;