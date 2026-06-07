require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const express = require("express");
const cors = require("cors");
const pool = require("../../shared/db");

const app = express();
const PORT = 3007;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ service: "inventory-service", status: "ok" });
});

app.get("/inventory/:productId", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT i.product_id, i.stock, i.updated_at, p.name
       FROM inventory i
       JOIN products p ON p.id = i.product_id
       WHERE i.product_id = ?`,
      [req.params.productId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Inventory not found" });
    }

    return res.json(rows[0]);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch inventory", details: error.message });
  }
});

app.put("/inventory/update", async (req, res) => {
  const { productId, stock } = req.body;

  if (!productId || stock === undefined) {
    return res.status(400).json({ error: "productId and stock are required" });
  }

  try {
    await pool.query(
      "INSERT INTO inventory (product_id, stock) VALUES (?, ?) ON DUPLICATE KEY UPDATE stock = VALUES(stock)",
      [productId, stock]
    );

    return res.json({ message: "Inventory updated", productId, stock });
  } catch (error) {
    return res.status(500).json({ error: "Failed to update inventory", details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`inventory-service running on port ${PORT}`);
});
