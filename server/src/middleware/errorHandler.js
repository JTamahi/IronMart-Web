const { HttpError } = require("../utils/httpError");

function notFound(req, res) {
  res.status(404).json({
    message: `Маршрут не найден: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof HttpError) {
    if (err.status >= 500) console.error("Server error:", err);
    return res.status(err.status).json({ message: err.message });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Некорректный JSON в запросе" });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Слишком большой запрос" });
  }

  if (err.code === "23505") {
    return res.status(409).json({ message: "Такая запись уже существует" });
  }

  if (err.code === "23503") {
    return res.status(409).json({ message: "Операция нарушает связи данных" });
  }

  if (err.code === "22P02" || err.code === "22003") {
    return res.status(400).json({ message: "Некорректные данные запроса" });
  }

  console.error("Unhandled error:", err);

  res.status(500).json({ message: "Внутренняя ошибка сервера" });
}

module.exports = { notFound, errorHandler };