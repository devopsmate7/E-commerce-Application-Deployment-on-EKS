require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const express = require("express");
const cors = require("cors");
const pool = require("../../shared/db");
const authMiddleware = require("../../shared/auth-middleware");

const app = express();
const PORT = 3009;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ service: "review-service", status: "ok" });
});

app.get("/reviews/:productId", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS user_name
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.product_id = ?
       ORDER BY r.id DESC`,
      [req.params.productId]
    );
    return res.json(rows);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch reviews", details: error.message });
  }
});

app.post("/reviews", authMiddleware, async (req, res) => {
  const { productId, rating, comment } = req.body;

  if (!productId || !rating) {
    return res.status(400).json({ error: "productId and rating are required" });
  }

  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: "rating must be between 1 and 5" });
  }

  try {
    const [result] = await pool.query(
      "INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)",
      [productId, req.user.id, rating, comment || null]
    );

    return res.status(201).json({
      message: "Review added",
      reviewId: result.insertId,
    });
  } catch (error) {
    return res.status(500).json({ error: "Failed to add review", details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`review-service running on port ${PORT}`);
});
