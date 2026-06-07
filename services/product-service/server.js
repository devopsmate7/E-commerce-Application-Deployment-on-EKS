require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const express = require("express");
const cors = require("cors");
const pool = require("../../shared/db");

const app = express();
const PORT = 3003;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ service: "product-service", status: "ok" });
});

app.get("/categories", async (_req, res) => {
  try {
    const [rows] = await pool.query("SELECT id, name FROM categories ORDER BY name");
    return res.json(rows);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch categories", details: error.message });
  }
});

app.get("/products", async (req, res) => {
  const { categoryId, search } = req.query;

  try {
    let sql = `
      SELECT p.id, p.name, p.description, p.price, p.image_url, p.category_id,
             c.name AS category_name, i.stock
      FROM products p
      JOIN categories c ON c.id = p.category_id
      LEFT JOIN inventory i ON i.product_id = p.id
      WHERE 1 = 1
    `;
    const params = [];

    if (categoryId) {
      sql += " AND p.category_id = ?";
      params.push(categoryId);
    }

    if (search) {
      sql += " AND (p.name LIKE ? OR p.description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += " ORDER BY p.id";

    const [rows] = await pool.query(sql, params);
    return res.json(rows);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch products", details: error.message });
  }
});

app.get("/products/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.name, p.description, p.price, p.image_url, p.category_id,
              c.name AS category_name, i.stock
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN inventory i ON i.product_id = p.id
       WHERE p.id = ?`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    return res.json(rows[0]);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch product", details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`product-service running on port ${PORT}`);
});
