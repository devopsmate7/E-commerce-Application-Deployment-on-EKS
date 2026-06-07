require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const express = require("express");
const cors = require("cors");
const axios = require("axios");
const pool = require("../../shared/db");
const authMiddleware = require("../../shared/auth-middleware");

const app = express();
const PORT = 3005;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ service: "order-service", status: "ok" });
});

app.post("/orders", authMiddleware, async (req, res) => {
  const userId = req.user.id;
  const { shippingAddress } = req.body;

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [cartItems] = await connection.query(
      `SELECT c.product_id, c.quantity, p.price, p.name
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?`,
      [userId]
    );

    if (cartItems.length === 0) {
      await connection.rollback();
      return res.status(400).json({ error: "Cart is empty" });
    }

    for (const item of cartItems) {
      const [stockRows] = await connection.query(
        "SELECT stock FROM inventory WHERE product_id = ? FOR UPDATE",
        [item.product_id]
      );

      if (stockRows.length === 0 || stockRows[0].stock < item.quantity) {
        await connection.rollback();
        return res.status(400).json({ error: `Insufficient stock for ${item.name}` });
      }
    }

    const totalAmount = cartItems.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    );

    const [orderResult] = await connection.query(
      "INSERT INTO orders (user_id, total_amount, status, shipping_address) VALUES (?, ?, 'PENDING', ?)",
      [userId, totalAmount, shippingAddress || null]
    );

    const orderId = orderResult.insertId;

    for (const item of cartItems) {
      await connection.query(
        "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
        [orderId, item.product_id, item.quantity, item.price]
      );

      await connection.query(
        "UPDATE inventory SET stock = stock - ? WHERE product_id = ?",
        [item.quantity, item.product_id]
      );
    }

    await connection.query("DELETE FROM cart_items WHERE user_id = ?", [userId]);
    await connection.query("UPDATE orders SET status = 'CONFIRMED' WHERE id = ?", [orderId]);
    await connection.commit();

    const paymentUrl = process.env.PAYMENT_SERVICE_URL || "http://127.0.0.1:3006";
    const notificationUrl = process.env.NOTIFICATION_SERVICE_URL || "http://127.0.0.1:3008";

    try {
      await axios.post(`${paymentUrl}/payments/process`, {
        orderId,
        amount: totalAmount,
        method: "CARD",
      });
    } catch (paymentError) {
      console.error("Payment service call failed:", paymentError.message);
    }

    try {
      await axios.post(`${notificationUrl}/notifications/send`, {
        userId,
        title: "Order Confirmed",
        message: `Your order #${orderId} has been placed successfully.`,
      });
    } catch (notificationError) {
      console.error("Notification service call failed:", notificationError.message);
    }

    return res.status(201).json({
      message: "Order placed successfully",
      orderId,
      totalAmount,
      status: "CONFIRMED",
    });
  } catch (error) {
    await connection.rollback();
    return res.status(500).json({ error: "Failed to create order", details: error.message });
  } finally {
    connection.release();
  }
});

app.get("/orders/:userId", authMiddleware, async (req, res) => {
  if (Number(req.user.id) !== Number(req.params.userId)) {
    return res.status(403).json({ error: "Access denied" });
  }

  try {
    const [rows] = await pool.query(
      "SELECT id, total_amount, status, shipping_address, created_at FROM orders WHERE user_id = ? ORDER BY id DESC",
      [req.params.userId]
    );
    return res.json(rows);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch orders", details: error.message });
  }
});

app.get("/orders/detail/:orderId", authMiddleware, async (req, res) => {
  try {
    const [orders] = await pool.query("SELECT * FROM orders WHERE id = ?", [req.params.orderId]);
    if (orders.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    if (Number(orders[0].user_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: "Access denied" });
    }

    const [items] = await pool.query(
      `SELECT oi.product_id, oi.quantity, oi.unit_price, p.name, p.image_url
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ?`,
      [req.params.orderId]
    );

    return res.json({ order: orders[0], items });
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch order details", details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`order-service running on port ${PORT}`);
});
