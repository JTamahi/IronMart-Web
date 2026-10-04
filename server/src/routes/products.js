const express = require("express");
const pool = require("../db/pool");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p.id,
        p.name,
        p.description,
        p.diameter,
        p.length,
        p.material,
        p.coating,
        p.head_type AS "headType",
        p.drive_type AS "driveType",
        p.price_minor AS "priceMinor",
        p.stock,
        p.unit,
        p.is_active AS "isActive",
        c.id AS "categoryId",
        c.name AS "category"
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.is_active = TRUE
      ORDER BY p.id
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Products error:", error);

    res.status(500).json({
      message: "Не удалось получить товары",
    });
  }
});

router.get("/:id", async (req, res) => {
  const productId = Number(req.params.id);

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({
      message: "Некорректный идентификатор товара",
    });
  }

  try {
    const result = await pool.query(
      `
        SELECT
          p.id,
          p.name,
          p.description,
          p.diameter,
          p.length,
          p.material,
          p.coating,
          p.head_type AS "headType",
          p.drive_type AS "driveType",
          p.price_minor AS "priceMinor",
          p.stock,
          p.unit,
          p.is_active AS "isActive",
          c.id AS "categoryId",
          c.name AS "category"
        FROM products p
        JOIN categories c ON c.id = p.category_id
        WHERE p.id = $1
          AND p.is_active = TRUE
      `,
      [productId]
    );

    const product = result.rows[0];

    if (!product) {
      return res.status(404).json({
        message: "Товар не найден",
      });
    }

    res.json(product);
  } catch (error) {
    console.error("Product error:", error);

    res.status(500).json({
      message: "Не удалось получить товар",
    });
  }
});

module.exports = router;