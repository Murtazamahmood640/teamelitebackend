import express from "express";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.get("/", (req, res) => {
  res.json({ message: "Test server running!" });
});

app.get("/api/calendar/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Calendar test endpoint working",
    timestamp: new Date().toISOString(),
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Test server running on port ${PORT}`);
  console.log(
    `📅 Test calendar endpoint: http://localhost:${PORT}/api/calendar/health`
  );
});
