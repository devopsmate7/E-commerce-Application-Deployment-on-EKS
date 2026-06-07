require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const express = require("express");
const cors = require("cors");
const pool = require("../../shared/db");
const authMiddleware = require("../../shared/auth-middleware");

const app = express();
const PORT = 3002;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ service: "user-service", status: "ok" });
});

app.get("/profile/:id", authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, phone, address, created_at FROM users WHERE id = ?",
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.json(rows[0]);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch profile", details: error.message });
  }
});

app.put("/profile/:id", authMiddleware, async (req, res) => {
  const { name, phone, address } = req.body;

  if (Number(req.user.id) !== Number(req.params.id)) {
    return res.status(403).json({ error: "You can update only your own profile" });
  }

  try {
    await pool.query("UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?", [
      name,
      phone || null,
      address || null,
      req.params.id,
    ]);

    const [rows] = await pool.query(
      "SELECT id, name, email, phone, address, created_at FROM users WHERE id = ?",
      [req.params.id]
    );

    return res.json({ message: "Profile updated", user: rows[0] });
  } catch (error) {
    return res.status(500).json({ error: "Failed to update profile", details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`user-service running on port ${PORT}`);
});
