require("dotenv").config();

const express = require("express");
const cors = require("cors");
const pool = require("./db/pool");
const productsRouter = require("./routes/products");
const authRouter = require("./routes/auth");
const adminRouter = require("./routes/admin");
const ordersRouter = require("./routes/orders");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use("/api/products", productsRouter);
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/orders", ordersRouter);

app.get("/api/health", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS database_time");

    res.json({
      status: "ok",
      message: "IronMart API is running",
      databaseTime: result.rows[0].database_time,
    });
  } catch (error) {
    console.error("Database connection error:", error);

    res.status(500).json({
      status: "error",
      message: "Could not connect to PostgreSQL",
    });
  }
});

app.listen(PORT, () => {
  console.log(`IronMart API: http://localhost:${PORT}`);
});