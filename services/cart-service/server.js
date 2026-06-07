require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const express = require("express");
const cors = require("cors");
const pool = require("../../shared/db");
const authMiddleware = require("../../shared/auth-middleware");

const app = express();
const PORT = 3004;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ service: "cart-service", status: "ok" });
});

app.get("/cart/:userId", authMiddleware, async (req, res) => {
  if (Number(req.user.id) !== Number(req.params.userId)) {
    return res.status(403).json({ error: "Access denied" });
  }

  try {
    const [rows] = await pool.query(
      `SELECT c.id, c.product_id, c.quantity, p.name, p.price, p.image_url,
              (c.quantity * p.price) AS line_total
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?
       ORDER BY c.id`,
      [req.params.userId]
    );

    const total = rows.reduce((sum, item) => sum + Number(item.line_total), 0);
    return res.json({ items: rows, total });
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch cart", details: error.message });
  }
});

app.post("/cart/add", authMiddleware, async (req, res) => {
  const { productId, quantity } = req.body;
  const userId = req.user.id;

  if (!productId) {
    return res.status(400).json({ error: "productId is required" });
  }

  const qty = Number(quantity || 1);
  if (qty < 1) {
    return res.status(400).json({ error: "quantity must be at least 1" });
  }

  try {
    const [stockRows] = await pool.query("SELECT stock FROM inventory WHERE product_id = ?", [productId]);
    if (stockRows.length === 0 || stockRows[0].stock < qty) {
      return res.status(400).json({ error: "Insufficient stock" });
    }

    await pool.query(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
      [userId, productId, qty]
    );

    return res.status(201).json({ message: "Item added to cart" });
  } catch (error) {
    return res.status(500).json({ error: "Failed to add item", details: error.message });
  }
});

app.delete("/cart/remove/:itemId", authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT user_id FROM cart_items WHERE id = ?", [req.params.itemId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Cart item not found" });
    }

    if (Number(rows[0].user_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: "Access denied" });
    }

    await pool.query("DELETE FROM cart_items WHERE id = ?", [req.params.itemId]);
    return res.json({ message: "Item removed from cart" });
  } catch (error) {
    return res.status(500).json({ error: "Failed to remove item", details: error.message });
  }
});

app.delete("/cart/clear/:userId", authMiddleware, async (req, res) => {
  if (Number(req.user.id) !== Number(req.params.userId)) {
    return res.status(403).json({ error: "Access denied" });
  }

  try {
    await pool.query("DELETE FROM cart_items WHERE user_id = ?", [req.params.userId]);
    return res.json({ message: "Cart cleared" });
  } catch (error) {
    return res.status(500).json({ error: "Failed to clear cart", details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`cart-service running on port ${PORT}`);
});
