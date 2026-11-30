const express = require("express");
const pool = require("../db/pool");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth);

router.post("/", async (req, res) => {
  const body = req.body ?? {};
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const address = typeof body.address === "string" ? body.address.trim() : "";
  const deliveryMethod = body.deliveryMethod;

  if (phone.length < 5 || phone.length > 30) {
    return res.status(400).json({ message: "Укажите корректный телефон" });
  }

  if (!["PICKUP", "DELIVERY"].includes(deliveryMethod)) {
    return res.status(400).json({ message: "Некорректный способ получения" });
  }

  if (deliveryMethod === "DELIVERY" && !address) {
    return res.status(400).json({ message: "Укажите адрес доставки" });
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return res.status(400).json({ message: "Корзина пуста" });
  }

  if (body.items.length > 50) {
    return res.status(400).json({ message: "Слишком много позиций" });
  }

  const wanted = new Map();

  for (const item of body.items) {
    const productId = Number(item?.productId ?? item?.id);
    const quantity = Number(item?.quantity);

    if (
      !Number.isInteger(productId) ||
      productId < 1 ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 1000
    ) {
      return res.status(400).json({ message: "Некорректные товары в заказе" });
    }

    wanted.set(productId, (wanted.get(productId) ?? 0) + quantity);
  }

  const ids = [...wanted.keys()];
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows: products } = await client.query(
      `SELECT id, name, price_minor, stock, is_active
       FROM products
       WHERE id = ANY($1::int[])
       ORDER BY id
       FOR UPDATE`,
      [ids]
    );

    if (products.length !== ids.length) {
      await client.query("ROLLBACK");
      return res.status(400).json({ message: "Некоторые товары не найдены" });
    }

    let total = 0;

    for (const p of products) {
      const quantity = wanted.get(p.id);

      if (!p.is_active) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          message: `Товар «${p.name}» недоступен`,
        });
      }

      if (p.stock < quantity) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          message: `Недостаточно товара «${p.name}». Доступно: ${p.stock}`,
        });
      }

      total += p.price_minor * quantity;
    }

    const order = await client.query(
      `INSERT INTO orders
         (user_id, status, phone, address, delivery_method, total_minor)
       VALUES ($1, 'NEW', $2, $3, $4, $5)
       RETURNING id`,
      [req.user.id, phone, address || null, deliveryMethod, total]
    );

    const orderId = order.rows[0].id;

    for (const p of products) {
      const quantity = wanted.get(p.id);

      await client.query(
        `INSERT INTO order_items
           (order_id, product_id, product_name, price_minor, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [orderId, p.id, p.name, p.price_minor, quantity]
      );

      await client.query(
        "UPDATE products SET stock = stock - $1 WHERE id = $2",
        [quantity, p.id]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({ id: orderId, totalMinor: total });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create order error:", error);

    if (error.code === "23503") {
      return res.status(401).json({
        message: "Пользователь не найден. Войдите заново.",
      });
    }

    res.status(500).json({ message: "Не удалось оформить заказ" });
  } finally {
    client.release();
  }
});

router.get("/my", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         o.id,
         o.status,
         o.total_minor AS "totalMinor",
         o.created_at AS "createdAt",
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
       WHERE o.user_id = $1
       ORDER BY o.id DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (error) {
    console.error("My orders error:", error);
    res.status(500).json({ message: "Не удалось получить заказы" });
  }
});

router.patch("/:id/cancel", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ message: "Некорректный ID заказа" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      "SELECT status FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE",
      [id, req.user.id]
    );

    if (!rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Заказ не найден" });
    }

    if (rows[0].status !== "NEW") {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "Отменить можно только новый заказ",
      });
    }

    await client.query(
      `UPDATE products p
       SET stock = p.stock + oi.quantity
       FROM order_items oi
       WHERE oi.product_id = p.id AND oi.order_id = $1`,
      [id]
    );

    await client.query(
      "UPDATE orders SET status = 'CANCELLED' WHERE id = $1",
      [id]
    );

    await client.query("COMMIT");
    res.json({ id, status: "CANCELLED" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Cancel order error:", error);
    res.status(500).json({ message: "Не удалось отменить заказ" });
  } finally {
    client.release();
  }
});

module.exports = router;