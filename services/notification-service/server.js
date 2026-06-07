require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const express = require("express");
const cors = require("cors");
const pool = require("../../shared/db");

const app = express();
const PORT = 3008;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ service: "notification-service", status: "ok" });
});

app.post("/notifications/send", async (req, res) => {
  const { userId, title, message } = req.body;

  if (!userId || !title || !message) {
    return res.status(400).json({ error: "userId, title and message are required" });
  }

  try {
    const [result] = await pool.query(
      "INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)",
      [userId, title, message]
    );

    return res.status(201).json({
      message: "Notification sent",
      notificationId: result.insertId,
    });
  } catch (error) {
    return res.status(500).json({ error: "Failed to send notification", details: error.message });
  }
});

app.get("/notifications/:userId", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, title, message, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC",
      [req.params.userId]
    );
    return res.json(rows);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch notifications", details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`notification-service running on port ${PORT}`);
});
