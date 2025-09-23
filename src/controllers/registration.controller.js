import Registration from "../models/registration.models.js";
import Event from "../models/event.models.js";
import User from "../models/user.models.js";
import { buildICS } from "../utils/ics.js";
import { generatePDFTicket } from "../utils/pdfTicket.js";
import {
  sendRegistrationApprovalEmail,
  sendRegistrationRejectionEmail,
  sendNewRegistrationEmail,
} from "../services/emailService.js";

async function getCounts(eventId) {
  const approved = await Registration.countDocuments({
    event: eventId,
    status: "approved",
  });
  const pending = await Registration.countDocuments({
    event: eventId,
    status: "pending",
  });
  return { approved, pending };
}

// Helper function to combine date and time into a Date object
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
    } else {
      // Assume 24h format if no period
      hour24 = hours;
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

export const registerForEvent = async (req, res) => {
  const { eventId } = req.body;
  const event = await Event.findById(eventId).populate(
    "organizer",
    "username email"
  );
  if (!event) return res.status(404).json({ message: "Event not found" });
  if (["cancelled", "completed"].includes(event.status))
    return res.status(400).json({ message: "Event not open" });
  const reg = await Registration.create({
    event: eventId,
    participant: req.user._id,
    status: "pending",
  });

  // Send email notification to organizer asynchronously
  const participant = await User.findById(req.user._id).select(
    "username email"
  );
  const populatedReg = { ...reg.toObject(), event, participant };
  sendNewRegistrationEmail(populatedReg, event.organizer).catch((err) =>
    console.error("Failed to send new registration email:", err)
  );

  res.status(201).json({ registration: reg, counts: await getCounts(eventId) });
};

export const cancelRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const reg = await Registration.findById(id).populate("event");

    if (!reg) {
      return res.status(404).json({ message: "Registration not found" });
    }

    // Check if user owns this registration
    if (reg.participant.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Forbidden" });
    }

    // Check if event has started
    const event = reg.event;
    const eventDateTime = new Date(
      `${event.date}T${convertTo24Hour(event.time)}`
    );
    const now = new Date();

    if (now >= eventDateTime) {
      return res.status(400).json({
        message: "Cannot cancel registration after event has started",
      });
    }

    // Check if registration is already cancelled
    if (reg.status === "cancelled") {
      return res
        .status(400)
        .json({ message: "Registration already cancelled" });
    }

    // Update registration status
    reg.status = "cancelled";
    await reg.save();

    // Get updated seat counts
    const counts = await getCounts(reg.event._id);

    res.json({
      message: "Registration cancelled successfully",
      registration: reg,
      counts,
    });
  } catch (error) {
    console.error("Error cancelling registration:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Helper function to convert 12-hour time to 24-hour format for date comparison
function convertTo24Hour(time12h) {
  if (!time12h) return "00:00";

  const [time, modifier] = time12h.split(" ");
  let [hours, minutes] = time.split(":");

  if (hours === "12") {
    hours = "00";
  }

  if (modifier === "PM") {
    hours = parseInt(hours, 10) + 12;
  }

  return `${hours}:${minutes || "00"}`;
}

export const myRegistrations = async (req, res) => {
  const regs = await Registration.find({ participant: req.user._id }).populate(
    "event"
  );
  res.json({ data: regs, registrations: regs });
};

export const eventRegistrations = async (req, res) => {
  console.log("[BACKEND REGISTRATIONS] eventRegistrations called");
  console.log("[BACKEND REGISTRATIONS] User:", req.user);
  console.log("[BACKEND REGISTRATIONS] Event ID:", req.params.eventId);

  const regs = await Registration.find({ event: req.params.eventId }).populate(
    "participant",
    "username fullName email"
  );
  console.log(
    "[BACKEND REGISTRATIONS] Found registrations count:",
    regs.length
  );
  console.log(
    "[BACKEND REGISTRATIONS] Registrations details:",
    regs.map((r) => ({
      id: r._id,
      participant: r.participant?.username,
      status: r.status,
    }))
  );

  res.json({ registrations: regs });
};

export const approveRegistration = async (req, res) => {
  try {
    console.log("approveRegistration called for id:", req.params.id);
    const { id } = req.params;
    const reg = await Registration.findById(id)
      .populate("event")
      .populate("participant", "username email");
    console.log("Registration found:", !!reg);
    if (!reg)
      return res.status(404).json({ message: "Registration not found" });
    console.log("Event populated:", !!reg.event);
    if (!reg.event) return res.status(404).json({ message: "Event not found" });
    console.log("User:", !!req.user);
    if (!req.user) return res.status(401).json({ message: "Unauthorized" });
    if (
      req.user.role !== "admin" &&
      req.user._id.toString() !== reg.event.organizer.toString()
    )
      return res.status(403).json({ message: "Forbidden" });
    // Check available seats
    const approvedCount = await Registration.countDocuments({
      event: reg.event._id,
      status: "approved",
    });
    console.log(
      "Approved count:",
      approvedCount,
      "Max seats:",
      reg.event.maxSeats
    );
    if (approvedCount >= reg.event.maxSeats) {
      return res.status(400).json({ message: "No seats available" });
    }
    reg.status = "approved";

    // Generate ICS ticket for approved registration
    console.log("Event date:", reg.event.date, "Time:", reg.event.time);
    const startDate = combineDateTime(reg.event.date, reg.event.time);
    console.log("Start date combined:", startDate);
    if (!startDate || isNaN(startDate.getTime())) {
      console.error(
        "Invalid date/time for event:",
        reg.event.date,
        reg.event.time
      );
      return res.status(400).json({ message: "Invalid event date or time" });
    }
    const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // Assume 1 hour duration
    console.log("End date:", endDate);
    const icsContent = buildICS({
      title: reg.event.title,
      description: reg.event.description,
      location: reg.event.venue,
      start: startDate,
      end: endDate,
      url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/events/${
        reg.event._id
      }`,
    });
    console.log("ICS content generated");
    reg.icsTicket = icsContent;

    // Generate PDF ticket immediately
    try {
      console.log("Generating PDF ticket for approved registration");
      const pdfBuffer = await generatePDFTicket(reg);
      reg.pdfTicket = pdfBuffer; // Store the PDF ticket
      console.log("PDF ticket generated successfully");
    } catch (error) {
      console.error("Failed to generate PDF ticket:", error);
      // Continue without PDF - ICS ticket is still available
    }

    await reg.save();
    console.log("Registration saved");

    // Send email notification to participant asynchronously
    // sendRegistrationApprovalEmail(reg).catch(err => console.error('Failed to send registration approval email:', err));

    res.json({ registration: reg });
  } catch (error) {
    console.error("Error in approveRegistration:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const downloadTicket = async (req, res) => {
  try {
    console.log(
      "ICS ticket download requested for registration:",
      req.params.id
    );
    const { id } = req.params;

    const reg = await Registration.findById(id).populate(
      "event participant",
      "username fullName email"
    );

    if (!reg) {
      console.log("Registration not found:", id);
      return res.status(404).json({ message: "Registration not found" });
    }

    if (reg.participant._id.toString() !== req.user._id.toString()) {
      console.log("Access forbidden - user mismatch");
      return res.status(403).json({ message: "Forbidden" });
    }

    if (reg.status !== "approved") {
      console.log("Registration not approved, status:", reg.status);
      return res
        .status(400)
        .json({ message: "Ticket only available for approved registrations" });
    }

    // Generate ICS ticket if it doesn't exist
    if (!reg.icsTicket) {
      console.log("ICS ticket not found, generating on-demand...");

      // Validate event data before proceeding
      if (!reg.event || !reg.event.date || !reg.event.time) {
        console.error("Missing event data:", {
          event: !!reg.event,
          date: reg.event?.date,
          time: reg.event?.time,
        });
        return res.status(400).json({ message: "Event data incomplete" });
      }

      console.log("Event date/time:", reg.event.date, reg.event.time);
      const startDate = combineDateTime(reg.event.date, reg.event.time);

      if (!startDate || isNaN(startDate.getTime())) {
        console.error(
          "Invalid date/time for event:",
          reg.event.date,
          reg.event.time,
          "Combined result:",
          startDate
        );
        return res.status(400).json({ message: "Invalid event date or time" });
      }

      const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // 1 hour duration
      const icsContent = buildICS({
        title: reg.event.title || "Event",
        description: reg.event.description || "",
        location: reg.event.venue || "",
        start: startDate,
        end: endDate,
        url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/events/${
          reg.event._id
        }`,
      });

      // Save the generated ICS ticket for future use
      reg.icsTicket = icsContent;
      await reg.save();
      console.log("ICS ticket generated and saved");
    }

    // Safe filename generation
    const eventTitle = reg.event?.title || "Event";
    const safeFilename = eventTitle.replace(/[^a-z0-9]/gi, "_").toLowerCase();

    res.setHeader("Content-Type", "text/calendar");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeFilename}_ticket.ics"`
    );
    res.send(reg.icsTicket);
  } catch (error) {
    console.error("Error generating ICS ticket:", error);
    res
      .status(500)
      .json({ message: "Failed to generate ticket", error: error.message });
  }
};

export const downloadPDFTicket = async (req, res) => {
  try {
    console.log(
      "PDF ticket download requested for registration:",
      req.params.id
    );
    const { id } = req.params;

    const reg = await Registration.findById(id)
      .populate("event")
      .populate("participant", "username fullName email");

    if (!reg) {
      console.log("Registration not found:", id);
      return res.status(404).json({ message: "Registration not found" });
    }

    console.log(
      "Registration found, participant:",
      reg.participant._id.toString()
    );
    console.log("Request user:", req.user._id.toString());

    if (reg.participant._id.toString() !== req.user._id.toString()) {
      console.log("Access forbidden - user mismatch");
      return res.status(403).json({ message: "Forbidden" });
    }

    if (reg.status !== "approved") {
      console.log("Registration not approved, status:", reg.status);
      return res.status(400).json({
        message: "PDF ticket only available for approved registrations",
      });
    }

    console.log("Generating PDF ticket...");
    console.log("Event data:", {
      title: reg.event.title,
      date: reg.event.date,
      time: reg.event.time,
      venue: reg.event.venue,
    });
    console.log("Participant data:", {
      username: reg.participant.username,
      fullName: reg.participant.fullName,
      email: reg.participant.email,
    });

    // Generate PDF ticket with enhanced error handling
    const pdfBuffer = await generatePDFTicket(reg);
    console.log("PDF generated successfully, size:", pdfBuffer.length);

    // Set response headers for PDF download
    const eventTitle = reg.event?.title || "Event";
    const safeFilename = eventTitle.replace(/[^a-z0-9]/gi, "_").toLowerCase();

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeFilename}_ticket.pdf"`
    );
    res.setHeader("Content-Length", pdfBuffer.length);

    // Send PDF buffer
    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error generating PDF ticket:", error);
    console.error("Error stack:", error.stack);
    res.status(500).json({
      message: "Failed to generate PDF ticket",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

export const rejectRegistration = async (req, res) => {
  try {
    console.log("rejectRegistration called for id:", req.params.id);
    const { id } = req.params;
    const reg = await Registration.findById(id)
      .populate("event")
      .populate("participant", "username email");
    console.log("Registration found:", !!reg);
    if (!reg)
      return res.status(404).json({ message: "Registration not found" });
    if (
      req.user.role !== "admin" &&
      req.user._id.toString() !== reg.event.organizer.toString()
    )
      return res.status(403).json({ message: "Forbidden" });
    reg.status = "rejected";
    await reg.save();
    console.log("Registration saved");

    // Send email notification to participant asynchronously
    sendRegistrationRejectionEmail(reg).catch((err) =>
      console.error("Failed to send registration rejection email:", err)
    );

    res.json({ registration: reg });
  } catch (error) {
    console.error("Error in rejectRegistration:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getAvailableSeats = async (req, res) => {
  const { id } = req.params;
  const event = await Event.findById(id);
  if (!event) return res.status(404).json({ message: "Event not found" });
  const approvedCount = await Registration.countDocuments({
    event: id,
    status: "approved",
  });
  const available = Math.max(event.maxSeats - approvedCount, 0);
  res.json({
    availableSeats: available,
    maxSeats: event.maxSeats,
    bookedSeats: approvedCount,
  });
};
