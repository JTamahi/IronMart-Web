const express = require("express");
const { requireAuth } = require("../middleware/auth");
const orders = require("../controllers/ordersController");

const router = express.Router();

router.use(requireAuth);

router.post("/", orders.createOrder);
router.get("/my", orders.getMyOrders);
router.patch("/:id/cancel", orders.cancelOrder);

module.exports = router;