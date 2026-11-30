const express = require("express");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const admin = require("../controllers/adminController");

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get("/check", admin.check);
router.get("/categories", admin.getCategories);

router.get("/products", admin.getProducts);
router.post("/products", admin.createProduct);
router.patch("/products/:id", admin.updateProduct);
router.delete("/products/:id", admin.removeProduct);

router.get("/orders", admin.getOrders);
router.patch("/orders/:id/status", admin.updateOrderStatus);

module.exports = router;