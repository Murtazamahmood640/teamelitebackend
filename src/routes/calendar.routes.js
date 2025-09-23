import { Router } from "express";
import { protect } from "../middlewares/auth.js";
import {
  getAuthUrl,
  handleCallback,
  addToCalendar,
  getCalendarStatus,
  revokeCalendarAccess,
} from "../controllers/calendar.controller.js";

const r = Router();

console.log("📅 Calendar routes loaded successfully");

// Health check endpoint
r.get("/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Universal Calendar Service is running - No OAuth required!",
    timestamp: new Date().toISOString(),
    routes: [
      "GET /info - Get calendar integration info",
      "GET /download/:registrationId - Download ICS file for registration",
      "GET /status - Check service status",
    ],
    method: "ics_download",
    supportedApps: [
      "Google Calendar",
      "Apple Calendar",
      "Microsoft Outlook",
      "Thunderbird",
      "Any ICS-compatible calendar",
    ],
  });
});

// Get calendar integration info (no auth needed for info)
r.get("/info", getAuthUrl);

// Handle OAuth callback (redirects to frontend)
r.get("/callback", handleCallback);

// Download ICS file for registration
r.get("/download/:registrationId", protect, addToCalendar);

// Alternative route for backward compatibility
r.post("/add/:registrationId", protect, addToCalendar);

// Check calendar service status
r.get("/status", protect, getCalendarStatus);

// Revoke access (not needed for ICS but kept for compatibility)
r.delete("/revoke", protect, revokeCalendarAccess);

console.log("📅 Calendar routes configured:", {
  info: "/info",
  callback: "/callback",
  download: "/download/:registrationId",
  add: "/add/:registrationId",
  status: "/status",
  revoke: "/revoke",
});

export default r;
