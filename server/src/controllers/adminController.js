const pool = require("../db/pool");
const { withTransaction } = require("../db/transaction");
const { HttpError } = require("../utils/httpError");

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

function parseId(value, label) {
  const id = Number(value);

  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw new HttpError(400, `Некорректный ID ${label}`);
  }

  return id;
}

function check(req, res) {
  res.json({
    message: "Доступ разрешён: пользователь ADMIN",
    user: req.user,
  });
}

async function getCategories(req, res) {
  const { rows } = await pool.query(
    "SELECT id, name FROM categories ORDER BY id"
  );

  res.json(rows);
}

async function getProducts(req, res) {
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
}

async function createProduct(req, res) {
  const body = req.body ?? {};
  const data = {};

  for (const key of ["name", "unit", "priceMinor", "stock", "categoryId"]) {
    const value = validators[key](body[key]);

    if (value === undefined) {
      throw new HttpError(400, `Некорректное поле: ${key}`);
    }

    data[key] = value;
  }

  const description =
    body.description === undefined
      ? null
      : validators.description(body.description);

  if (description === undefined) {
    throw new HttpError(400, "Некорректное описание");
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
    if (error.code === "23503") {
      throw new HttpError(400, "Категория не найдена");
    }
    throw error;
  }
}

async function updateProduct(req, res) {
  const id = parseId(req.params.id, "товара");
  const body = req.body ?? {};
  const sets = [];
  const values = [];

  for (const key of Object.keys(columns)) {
    if (body[key] === undefined) continue;

    const value = validators[key](body[key]);

    if (value === undefined) {
      throw new HttpError(400, `Некорректное поле: ${key}`);
    }

    values.push(value);
    sets.push(`${columns[key]} = $${values.length}`);
  }

  if (sets.length === 0) {
    throw new HttpError(400, "Нет данных для изменения");
  }

  values.push(id);

  try {
    const { rows } = await pool.query(
      `UPDATE products
       SET ${sets.join(", ")}
       WHERE id = $${values.length}
       RETURNING id`,
      values
    );

    if (!rows[0]) {
      throw new HttpError(404, "Товар не найден");
    }

    res.json(rows[0]);
  } catch (error) {
    if (error.code === "23503") {
      throw new HttpError(400, "Категория не найдена");
    }
    throw error;
  }
}

async function removeProduct(req, res) {
  const id = parseId(req.params.id, "товара");

  try {
    const { rows } = await pool.query(
      "DELETE FROM products WHERE id = $1 RETURNING id",
      [id]
    );

    if (!rows[0]) {
      throw new HttpError(404, "Товар не найден");
    }

    res.status(204).end();
  } catch (error) {
    if (error.code === "23503") {
      throw new HttpError(
        409,
        "Товар есть в заказах, поэтому удалить его нельзя. Скройте его."
      );
    }
    throw error;
  }
}

async function getOrders(req, res) {
  const { rows } = await pool.query(
    `SELECT
       o.id,
       o.status,
       o.phone AS "customerPhone",
       o.address,
       o.delivery_method AS "deliveryMethod",
       o.total_minor AS "totalMinor",
       o.delivery_fee_minor AS "deliveryFeeMinor",
       o.payment_method AS "paymentMethod",
       o.payment_status AS "paymentStatus",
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
}

async function updateOrderStatus(req, res) {
  const id = parseId(req.params.id, "заказа");
  const status = req.body?.status;

  if (!ORDER_STATUSES.includes(status)) {
    throw new HttpError(400, "Некорректный статус");
  }

  const result = await withTransaction(async (client) => {
    const current = await client.query(
      "SELECT status FROM orders WHERE id = $1 FOR UPDATE",
      [id]
    );

    if (!current.rows[0]) {
      throw new HttpError(404, "Заказ не найден");
    }

    const oldStatus = current.rows[0].status;

    if (oldStatus === status) return { id, status };

    if (oldStatus === "CANCELLED") {
      throw new HttpError(409, "Отменённый заказ нельзя восстановить");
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

    await client.query(
      `UPDATE orders
       SET status = $1::varchar,
           payment_status = CASE
             WHEN $1::varchar = 'COMPLETED' AND payment_status = 'UNPAID'
               THEN 'PAID'
             WHEN $1::varchar = 'CANCELLED' AND payment_status = 'PAID'
               THEN 'REFUNDED'
             ELSE payment_status
           END
       WHERE id = $2`,
      [status, id]
    );

    return { id, status };
  });

  res.json(result);
}


module.exports = {
  check,
  getCategories,
  getProducts,
  createProduct,
  updateProduct,
  removeProduct,
  getOrders,
  updateOrderStatus,
};