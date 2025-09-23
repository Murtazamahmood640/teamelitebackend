import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import calendarRoutes from "./src/routes/calendar.routes.js";

const app = express();

dotenv.config();

app.use(cors({ origin: "*", credentials: true }));
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) =>
  res.json({ status: "ok", name: "EventSphere API - Minimal" })
);

console.log("📅 Loading calendar routes...");
app.use("/api/calendar", calendarRoutes);
console.log("✅ Calendar routes loaded at /api/calendar");

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Minimal server running on port ${PORT}`);
  console.log(
    `📅 Test calendar endpoint: http://localhost:${PORT}/api/calendar/health`
  );
});

export default app;
