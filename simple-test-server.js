import express from "express";
import cors from "cors";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Basic middleware
app.use(cors({ origin: "*" }));
app.use(express.json());

// Test route
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    message: "Test server is running",
    timestamp: new Date().toISOString(),
  });
});

// Calendar test route
app.get("/api/calendar/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Calendar endpoint is accessible",
    timestamp: new Date().toISOString(),
  });
});

// Calendar auth test route
app.get("/api/calendar/auth", (req, res) => {
  res.json({
    status: "ok",
    message: "Calendar auth endpoint is accessible",
    authUrl: "https://accounts.google.com/oauth/authorize?test=true",
    timestamp: new Date().toISOString(),
  });
});

// Environment check route
app.get("/api/env-check", (req, res) => {
  res.json({
    NODE_ENV: process.env.NODE_ENV || "development",
    PORT: process.env.PORT || 3000,
    MONGODB_URI: process.env.MONGODB_URI ? "Set" : "Missing",
    CALENDAR_CLIENTID: process.env.CALENDAR_CLIENTID ? "Set" : "Missing",
    CALENDAR_CLIENT_SECRET: process.env.CALENDAR_CLIENT_SECRET
      ? "Set"
      : "Missing",
    FRONTEND_URL: process.env.FRONTEND_URL || "Not set",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Test server running on port ${PORT}`);
  console.log(`📋 Test endpoints:`);
  console.log(`   - Base: http://localhost:${PORT}/`);
  console.log(
    `   - Calendar Health: http://localhost:${PORT}/api/calendar/health`
  );
  console.log(`   - Calendar Auth: http://localhost:${PORT}/api/calendar/auth`);
  console.log(`   - Environment: http://localhost:${PORT}/api/env-check`);
  console.log(`\n✅ Server is ready for testing`);
});

export default app;
