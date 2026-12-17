const pool = require("../db/pool");
const { withTransaction } = require("../db/transaction");
const { HttpError } = require("../utils/httpError");

const DELIVERY_FEE_MINOR = 250000; // 2 500 ₸
const PAYMENT_METHODS = ["ON_RECEIPT", "ONLINE"];

async function createOrder(req, res) {
  const body = req.body ?? {};
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const address = typeof body.address === "string" ? body.address.trim() : "";
  const deliveryMethod = body.deliveryMethod;
  const paymentMethod = body.paymentMethod ?? "ON_RECEIPT";

  if (phone.length < 5 || phone.length > 30) {
    throw new HttpError(400, "Укажите корректный телефон");
  }

  if (!["PICKUP", "DELIVERY"].includes(deliveryMethod)) {
    throw new HttpError(400, "Некорректный способ получения");
  }

  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    throw new HttpError(400, "Некорректный способ оплаты");
  }

  if (deliveryMethod === "DELIVERY" && !address) {
    throw new HttpError(400, "Укажите адрес доставки");
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw new HttpError(400, "Корзина пуста");
  }

  if (body.items.length > 50) {
    throw new HttpError(400, "Слишком много позиций");
  }

  const wanted = new Map();

  for (const item of body.items) {
    const productId = Number(item?.productId ?? item?.id);
    const quantity = Number(item?.quantity);

    if (
      !Number.isInteger(productId) ||
      productId < 1 ||
      productId > 2147483647 ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 1000
    ) {
      throw new HttpError(400, "Некорректные товары в заказе");
    }

    wanted.set(productId, (wanted.get(productId) ?? 0) + quantity);
  }

  const ids = [...wanted.keys()];
  const deliveryFee = deliveryMethod === "DELIVERY" ? DELIVERY_FEE_MINOR : 0;
  const paymentStatus = paymentMethod === "ONLINE" ? "PAID" : "UNPAID";

  try {
    const result = await withTransaction(async (client) => {
      const { rows: products } = await client.query(
        `SELECT id, name, price_minor, stock, is_active
         FROM products
         WHERE id = ANY($1::int[])
         ORDER BY id
         FOR UPDATE`,
        [ids]
      );

      if (products.length !== ids.length) {
        throw new HttpError(400, "Некоторые товары не найдены");
      }

      let itemsTotal = 0;

      for (const p of products) {
        const quantity = wanted.get(p.id);

        if (!p.is_active) {
          throw new HttpError(409, `Товар «${p.name}» недоступен`);
        }

        if (p.stock < quantity) {
          throw new HttpError(
            409,
            `Недостаточно товара «${p.name}». Доступно: ${p.stock}`
          );
        }

        itemsTotal += p.price_minor * quantity;
      }

      const total = itemsTotal + deliveryFee;

      const order = await client.query(
        `INSERT INTO orders
           (user_id, status, phone, address, delivery_method, total_minor,
            delivery_fee_minor, payment_method, payment_status)
         VALUES ($1, 'NEW', $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          req.user.id,
          phone,
          address || null,
          deliveryMethod,
          total,
          deliveryFee,
          paymentMethod,
          paymentStatus,
        ]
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

      return {
        id: orderId,
        totalMinor: total,
        deliveryFeeMinor: deliveryFee,
        paymentStatus,
      };
    });

    res.status(201).json(result);
  } catch (error) {
    if (error.code === "23503") {
      throw new HttpError(401, "Пользователь не найден. Войдите заново.");
    }
    throw error;
  }
}

async function getMyOrders(req, res) {
  const { rows } = await pool.query(
    `SELECT
       o.id,
       o.status,
       o.total_minor AS "totalMinor",
       o.delivery_fee_minor AS "deliveryFeeMinor",
       o.delivery_method AS "deliveryMethod",
       o.address,
       o.payment_method AS "paymentMethod",
       o.payment_status AS "paymentStatus",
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
}

async function cancelOrder(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw new HttpError(400, "Некорректный ID заказа");
  }

  const result = await withTransaction(async (client) => {
    const { rows } = await client.query(
      "SELECT status FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE",
      [id, req.user.id]
    );

    if (!rows[0]) {
      throw new HttpError(404, "Заказ не найден");
    }

    if (rows[0].status !== "NEW") {
      throw new HttpError(409, "Отменить можно только новый заказ");
    }

    await client.query(
      `UPDATE products p
       SET stock = p.stock + oi.quantity
       FROM order_items oi
       WHERE oi.product_id = p.id AND oi.order_id = $1`,
      [id]
    );

    await client.query(
      `UPDATE orders
       SET status = 'CANCELLED',
           payment_status = CASE
             WHEN payment_status = 'PAID' THEN 'REFUNDED'
             ELSE payment_status
           END
       WHERE id = $1`,
      [id]
    );

    return { id, status: "CANCELLED" };
  });

  res.json(result);
}

module.exports = { createOrder, getMyOrders, cancelOrder };