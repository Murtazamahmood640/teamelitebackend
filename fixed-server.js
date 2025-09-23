import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Models (Simplified for this demo)
const RegistrationSchema = new mongoose.Schema({
  participant: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  event: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
  status: { type: String, default: "pending" },
  icsTicket: String,
  createdAt: { type: Date, default: Date.now },
});

const EventSchema = new mongoose.Schema({
  title: String,
  description: String,
  date: Date,
  time: String,
  venue: String,
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
});

const UserSchema = new mongoose.Schema({
  username: String,
  fullName: String,
  email: String,
  role: { type: String, default: "participant" },
});

const Registration = mongoose.model("Registration", RegistrationSchema);
const Event = mongoose.model("Event", EventSchema);
const User = mongoose.model("User", UserSchema);

// Helper function to combine date and time
function combineDateTime(date, time) {
  try {
    if (!time || typeof time !== "string") return null;
    const parts = time.split(" ");
    let timeStr = parts[0];
    let period = parts[1];
    const [hours, minutes] = timeStr.split(":").map(Number);
    if (isNaN(hours) || isNaN(minutes)) return null;
    let hour24 = hours;
    if (period) {
      period = period.toUpperCase();
      if (period === "PM" && hours !== 12) hour24 = hours + 12;
      else if (period === "AM" && hours === 12) hour24 = 0;
    }
    if (hour24 < 0 || hour24 > 23 || minutes < 0 || minutes > 59) return null;
    const combined = new Date(date);
    if (isNaN(combined.getTime())) return null;
    combined.setHours(hour24, minutes, 0, 0);
    return combined;
  } catch (error) {
    console.error("Error in combineDateTime:", error);
    return null;
  }
}

// ICS Builder function with enhanced validation
function buildICS({
  title,
  description = "",
  location = "",
  start,
  end,
  url,
  organizer = "noreply@eventsphere.com",
}) {
  // Enhanced date validation and formatting
  const dt = (d) => {
    try {
      const date = new Date(d);
      if (isNaN(date.getTime())) {
        throw new Error(`Invalid date: ${d}`);
      }
      return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    } catch (error) {
      console.error("Date formatting error:", error);
      // Return current time as fallback
      return new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    }
  };

  const uid = `${Date.now()}-${Math.random()
    .toString(36)
    .substr(2, 9)}@eventsphere.com`;
  const now = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  // Validate start date
  if (!start || isNaN(new Date(start).getTime())) {
    throw new Error(`Invalid start date: ${start}`);
  }

  // Generate end date if not provided or invalid
  let endDate = end;
  if (!end || isNaN(new Date(end).getTime())) {
    endDate = new Date(new Date(start).getTime() + 2 * 60 * 60 * 1000); // Default 2h
  }

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EventSphere//Event Management System//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:EventSphere Events",
    "X-WR-CALDESC:Events from EventSphere Event Management System",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `DTSTART:${dt(start)}`,
    `DTEND:${dt(endDate)}`,
    `SUMMARY:${escapeICal(title)}`,
    `DESCRIPTION:${escapeICal(description)}`,
    location ? `LOCATION:${escapeICal(location)}` : null,
    organizer ? `ORGANIZER:mailto:${organizer}` : null,
    url ? `URL:${url}` : null,
    "STATUS:CONFIRMED",
    "SEQUENCE:0",
    "TRANSP:OPAQUE",
    "BEGIN:VALARM",
    "TRIGGER:-PT15M", // 15 minutes before
    "ACTION:DISPLAY",
    `DESCRIPTION:Reminder: ${escapeICal(title)} starts in 15 minutes`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);

  return lines.join("\\r\\n");
}

function escapeICal(str = "") {
  return String(str)
    .replace(/\\\\/g, "\\\\\\\\") // Escape backslashes first
    .replace(/,/g, "\\\\,") // Escape commas
    .replace(/;/g, "\\\\;") // Escape semicolons
    .replace(/\\n/g, "\\\\n") // Escape newlines
    .replace(/\\r/g, "") // Remove carriage returns
    .substring(0, 1000); // Limit length for compatibility
}

// Mock protect middleware
const protect = (req, res, next) => {
  // For demo purposes, create a mock user
  req.user = { _id: "68caf275dca007c45120ae59", role: "participant" };
  next();
};

// Routes
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    name: "EventSphere API - Fixed Version",
    timestamp: new Date().toISOString(),
    endpoints: {
      calendar_health: "GET /api/calendar/health",
      calendar_download: "GET /api/calendar/download/:registrationId",
      ics_ticket: "GET /api/registrations/:id/ticket",
    },
  });
});

app.get("/api/calendar/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Universal Calendar Service is running - Fixed!",
    timestamp: new Date().toISOString(),
    method: "ics_download",
  });
});

// Fixed calendar download endpoint
app.get("/api/calendar/download/:registrationId", protect, async (req, res) => {
  try {
    const { registrationId } = req.params;
    console.log("📅 Calendar download requested for:", registrationId);

    // Mock registration data for testing
    const mockRegistration = {
      _id: registrationId,
      participant: {
        _id: req.user._id,
        fullName: "Test User",
        username: "testuser",
      },
      event: {
        _id: "event123",
        title: "Sample Event",
        description: "This is a sample event for testing",
        date: new Date(),
        time: "10:00 AM",
        venue: "Test Venue",
      },
      status: "approved",
    };

    const event = mockRegistration.event;
    const startDateTime = combineDateTime(event.date, event.time) || new Date();
    const endDateTime = new Date(startDateTime.getTime() + 2 * 60 * 60 * 1000);

    const icsContent = buildICS({
      title: event.title,
      description: `${event.description}\\n\\nRegistration ID: ${mockRegistration._id}\\nParticipant: ${mockRegistration.participant.fullName}`,
      location: event.venue,
      start: startDateTime,
      end: endDateTime,
      url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/events/${
        event._id
      }`,
      organizer: "noreply@eventsphere.com",
    });

    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${event.title
        .replace(/[^a-z0-9]/gi, "_")
        .toLowerCase()}_event.ics"`
    );
    res.setHeader("Cache-Control", "no-cache");

    console.log("✅ Calendar file generated for:", event.title);
    res.send(icsContent);
  } catch (error) {
    console.error("❌ Calendar download error:", error);
    res
      .status(500)
      .json({
        message: "Failed to generate calendar file",
        error: error.message,
      });
  }
});

// Fixed ICS ticket endpoint
app.get("/api/registrations/:id/ticket", protect, async (req, res) => {
  try {
    const { id } = req.params;
    console.log("🎫 ICS ticket download requested for:", id);

    // Mock registration data for testing
    const mockRegistration = {
      _id: id,
      participant: {
        _id: req.user._id,
        fullName: "Test User",
        username: "testuser",
      },
      event: {
        _id: "event123",
        title: "Sample Event",
        description: "This is a sample event for testing",
        date: new Date(),
        time: "10:00 AM",
        venue: "Test Venue",
      },
      status: "approved",
      icsTicket: null,
    };

    // Generate ICS ticket on-demand
    console.log("📝 Generating ICS ticket on-demand...");

    const startDate =
      combineDateTime(
        mockRegistration.event.date,
        mockRegistration.event.time
      ) || new Date();
    const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);

    const icsContent = buildICS({
      title: mockRegistration.event.title,
      description: mockRegistration.event.description,
      location: mockRegistration.event.venue,
      start: startDate,
      end: endDate,
      url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/events/${
        mockRegistration.event._id
      }`,
    });

    res.setHeader("Content-Type", "text/calendar");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${mockRegistration.event.title
        .replace(/[^a-z0-9]/gi, "_")
        .toLowerCase()}_ticket.ics"`
    );

    console.log("✅ ICS ticket sent for:", mockRegistration.event.title);
    res.send(icsContent);
  } catch (error) {
    console.error("❌ ICS ticket error:", error);
    res
      .status(500)
      .json({ message: "Failed to generate ticket", error: error.message });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error("Server Error:", error);
  res.status(500).json({
    message: "Internal Server Error",
    error:
      process.env.NODE_ENV === "development"
        ? error.message
        : "Something went wrong",
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Endpoint not found" });
});

// Connect to MongoDB and start server
async function startServer() {
  try {
    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log("✅ Connected to MongoDB");
    } else {
      console.log("⚠️  No MongoDB URI found, running with mock data");
    }

    app.listen(PORT, () => {
      console.log(`🚀 Fixed EventSphere server running on port ${PORT}`);
      console.log(
        `📋 Health check: http://localhost:${PORT}/api/calendar/health`
      );
      console.log(`🔧 Test endpoints:`);
      console.log(`   Calendar: GET /api/calendar/download/test123`);
      console.log(`   Ticket: GET /api/registrations/test123/ticket`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
