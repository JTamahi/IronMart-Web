const express = require("express");
const pool = require("../db/pool");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth, requireAdmin);

const ORDER_STATUSES = ["NEW", "CONFIRMED", "COMPLETED", "CANCELLED"];

const isInt = (v, max = 2000000000) =>
  Number.isInteger(v) && v >= 0 && v <= max;

const text = (v, max) =>
  typeof v === "string" && v.trim().length > 0 && v.trim().length <= max
    ? v.trim()
    : undefined;

const validators = {
  name: (v) => text(v, 200),
  unit: (v) => text(v, 50),
  description: (v) =>
    v === null || v === ""
      ? null
      : typeof v === "string" && v.length <= 2000
        ? v.trim()
        : undefined,
  priceMinor: (v) => (isInt(v) ? v : undefined),
  stock: (v) => (isInt(v) ? v : undefined),
  categoryId: (v) => (isInt(v, 2147483647) && v > 0 ? v : undefined),
  isActive: (v) => (typeof v === "boolean" ? v : undefined),
};

const columns = {
  name: "name",
  description: "description",
  priceMinor: "price_minor",
  stock: "stock",
  unit: "unit",
  categoryId: "category_id",
  isActive: "is_active",
};

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
}

router.get("/check", (req, res) => {
  res.json({
    message: "Доступ разрешён: пользователь ADMIN",
    user: req.user,
  });
});

router.get("/categories", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, name FROM categories ORDER BY id"
    );
    res.json(rows);
  } catch (error) {
    console.error("Admin categories error:", error);
    res.status(500).json({ message: "Не удалось получить категории" });
  }
});

router.get("/products", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT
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
       ORDER BY p.id`
    );
    res.json(rows);
  } catch (error) {
    console.error("Admin products error:", error);
    res.status(500).json({ message: "Не удалось получить товары" });
  }
});

router.post("/products", async (req, res) => {
  const body = req.body ?? {};
  const data = {};

  for (const key of ["name", "unit", "priceMinor", "stock", "categoryId"]) {
    const value = validators[key](body[key]);
    if (value === undefined) {
      return res.status(400).json({ message: `Некорректное поле: ${key}` });
    }
    data[key] = value;
  }

  const description =
    body.description === undefined
      ? null
      : validators.description(body.description);

  if (description === undefined) {
    return res.status(400).json({ message: "Некорректное описание" });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO products
         (category_id, name, description, price_minor, stock, unit, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE)
       RETURNING id`,
      [
        data.categoryId,
        data.name,
        description,
        data.priceMinor,
        data.stock,
        data.unit,
      ]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error("Admin product create error:", error);
    if (error.code === "23503") {
      return res.status(400).json({ message: "Категория не найдена" });
    }
    res.status(500).json({ message: "Не удалось добавить товар" });
  }
});

router.patch("/products/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "Некорректный ID товара" });

  const body = req.body ?? {};
  const sets = [];
  const values = [];

  for (const key of Object.keys(columns)) {
    if (body[key] === undefined) continue;

    const value = validators[key](body[key]);
    if (value === undefined) {
      return res.status(400).json({ message: `Некорректное поле: ${key}` });
    }

    values.push(value);
    sets.push(`${columns[key]} = $${values.length}`);
  }

  if (sets.length === 0) {
    return res.status(400).json({ message: "Нет данных для изменения" });
  }

  values.push(id);

  try {
    const { rows } = await pool.query(
      `UPDATE products SET ${sets.join(", ")}
       WHERE id = $${values.length}
       RETURNING id`,
      values
    );

    if (!rows[0]) {
      return res.status(404).json({ message: "Товар не найден" });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error("Admin product update error:", error);
    if (error.code === "23503") {
      return res.status(400).json({ message: "Категория не найдена" });
    }
    res.status(500).json({ message: "Не удалось изменить товар" });
  }
});

router.delete("/products/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "Некорректный ID товара" });

  try {
    const { rows } = await pool.query(
      "DELETE FROM products WHERE id = $1 RETURNING id",
      [id]
    );

    if (!rows[0]) {
      return res.status(404).json({ message: "Товар не найден" });
    }

    res.status(204).end();
  } catch (error) {
    console.error("Admin product delete error:", error);
    if (error.code === "23503") {
      return res.status(409).json({
        message:
          "Товар есть в заказах, поэтому удалить его нельзя. Скройте его.",
      });
    }
    res.status(500).json({ message: "Не удалось удалить товар" });
  }
});

router.get("/orders", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         o.id,
         o.status,
         o.phone AS "customerPhone",
         o.address,
         o.delivery_method AS "deliveryMethod",
         o.total_minor AS "totalMinor",
         o.created_at AS "createdAt",
         u.name AS "customerName",
         u.email AS "customerEmail",
         COALESCE((
           SELECT json_agg(json_build_object(
             'productName', oi.product_name,
             'quantity', oi.quantity,
             'priceMinor', oi.price_minor
           ) ORDER BY oi.id)
           FROM order_items oi
           WHERE oi.order_id = o.id
         ), '[]'::json) AS items
       FROM orders o
       JOIN users u ON u.id = o.user_id
       ORDER BY o.id DESC`
    );
    res.json(rows);
  } catch (error) {
    console.error("Admin orders error:", error);
    res.status(500).json({ message: "Не удалось получить заказы" });
  }
});

router.patch("/orders/:id/status", async (req, res) => {
  const id = parseId(req.params.id);
  const status = req.body?.status;

  if (!id) return res.status(400).json({ message: "Некорректный ID заказа" });
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ message: "Некорректный статус" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const current = await client.query(
      "SELECT status FROM orders WHERE id = $1 FOR UPDATE",
      [id]
    );

    if (!current.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Заказ не найден" });
    }

    const oldStatus = current.rows[0].status;

    if (oldStatus === status) {
      await client.query("ROLLBACK");
      return res.json({ id, status });
    }

    if (oldStatus === "CANCELLED") {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "Отменённый заказ нельзя восстановить",
      });
    }

    if (status === "CANCELLED") {
      await client.query(
        `UPDATE products p
         SET stock = p.stock + oi.quantity
         FROM order_items oi
         WHERE oi.product_id = p.id AND oi.order_id = $1`,
        [id]
      );
    }

    await client.query("UPDATE orders SET status = $1 WHERE id = $2", [
      status,
      id,
    ]);

    await client.query("COMMIT");
    res.json({ id, status });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Admin order status error:", error);
    res.status(500).json({ message: "Не удалось изменить статус" });
  } finally {
    client.release();
  }
});

module.exports = router;