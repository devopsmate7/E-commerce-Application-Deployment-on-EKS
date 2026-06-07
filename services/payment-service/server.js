require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const express = require("express");
const cors = require("cors");
const pool = require("../../shared/db");

const app = express();
const PORT = 3006;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ service: "payment-service", status: "ok" });
});

app.post("/payments/process", async (req, res) => {
  const { orderId, amount, method } = req.body;

  if (!orderId || !amount) {
    return res.status(400).json({ error: "orderId and amount are required" });
  }

  try {
    const transactionId = `TXN-${Date.now()}-${orderId}`;

    const [result] = await pool.query(
      "INSERT INTO payments (order_id, amount, method, status, transaction_id) VALUES (?, ?, ?, 'SUCCESS', ?)",
      [orderId, amount, method || "CARD", transactionId]
    );

    return res.status(201).json({
      message: "Payment processed successfully",
      paymentId: result.insertId,
      transactionId,
      status: "SUCCESS",
    });
  } catch (error) {
    return res.status(500).json({ error: "Payment failed", details: error.message });
  }
});

app.get("/payments/:orderId", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, order_id, amount, method, status, transaction_id, created_at FROM payments WHERE order_id = ?",
      [req.params.orderId]
    );
    return res.json(rows);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch payment", details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`payment-service running on port ${PORT}`);
});
