const pool = require("../db/pool");
const { HttpError } = require("../utils/httpError");

const PRODUCT_COLUMNS = `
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
`;

async function getProducts(req, res) {
  const { rows } = await pool.query(
    `SELECT ${PRODUCT_COLUMNS}
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE p.is_active = TRUE
     ORDER BY p.id`
  );

  res.json(rows);
}

async function getProduct(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
    throw new HttpError(400, "Некорректный идентификатор товара");
  }

  const { rows } = await pool.query(
    `SELECT ${PRODUCT_COLUMNS}
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE p.id = $1 AND p.is_active = TRUE`,
    [id]
  );

  if (!rows[0]) {
    throw new HttpError(404, "Товар не найден");
  }

  res.json(rows[0]);
}

module.exports = { getProducts, getProduct };