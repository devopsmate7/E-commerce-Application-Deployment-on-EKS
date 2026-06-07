require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../../shared/db");

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ service: "auth-service", status: "ok" });
});

app.post("/register", async (req, res) => {
  const { name, email, password, phone, address } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: "name, email and password are required" });
  }

  try {
    const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: "Email already registered" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password_hash, phone, address) VALUES (?, ?, ?, ?, ?)",
      [name, email, passwordHash, phone || null, address || null]
    );

    const token = jwt.sign(
      { id: result.insertId, email, name },
      process.env.JWT_SECRET || "devopsmate7-ecommerce-jwt-secret-change-in-prod",
      { expiresIn: "12h" }
    );

    return res.status(201).json({
      message: "Registration successful",
      token,
      user: { id: result.insertId, name, email },
    });
  } catch (error) {
    return res.status(500).json({ error: "Registration failed", details: error.message });
  }
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  try {
    const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    if (rows.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      process.env.JWT_SECRET || "devopsmate7-ecommerce-jwt-secret-change-in-prod",
      { expiresIn: "12h" }
    );

    return res.json({
      message: "Login successful",
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    return res.status(500).json({ error: "Login failed", details: error.message });
  }
});

app.get("/verify", (req, res) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ valid: false });
  }

  try {
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET || "devopsmate7-ecommerce-jwt-secret-change-in-prod"
    );
    return res.json({ valid: true, user: payload });
  } catch (error) {
    return res.status(401).json({ valid: false });
  }
});

app.listen(PORT, () => {
  console.log(`auth-service running on port ${PORT}`);
});
