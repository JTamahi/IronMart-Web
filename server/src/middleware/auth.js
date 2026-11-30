const jwt = require("jsonwebtoken");
const { HttpError } = require("../utils/httpError");


function requireAuth(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return next(new HttpError(401, "Требуется авторизация"));
  }

  const token = header.split(" ")[1];

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new HttpError(401, "Сессия недействительна"));
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "ADMIN") {
    return next(new HttpError(403, "Доступ запрещён"));
  }

  next();
}

module.exports = { requireAuth, requireAdmin };