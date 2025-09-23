import Attendance from "../models/attendance.models.js";
import Registration from "../models/registration.models.js";
import Event from "../models/event.models.js";
import User from "../models/user.models.js";
import Certificate from "../models/certificate.models.js";
import Notification from "../models/notification.models.js";
import path from "path";
import fs from "fs";

export const requestCertificate = async (req, res) => {
  const { eventId } = req.body;
  const userId = req.user._id;

  // Check if user attended the event
  const attendance = await Attendance.findOne({
    event: eventId,
    participant: userId,
    attended: true,
  });
  if (!attendance) {
    return res.status(403).json({ message: "You did not attend this event" });
  }

  // Check if certificate already exists
  const existingCert = await Certificate.findOne({
    event: eventId,
    participant: userId,
  });
  if (existingCert) {
    if (existingCert.status === "issued") {
      return res.status(400).json({ message: "Certificate already issued" });
    }
    return res
      .status(200)
      .json({ message: "Certificate request already submitted" });
  }

  // Create certificate request
  const cert = new Certificate({
    event: eventId,
    participant: userId,
    status: "requested",
    certificateUrl: "", // Will be set when issued
  });
  await cert.save();

  res
    .status(201)
    .json({
      message: "Certificate request submitted successfully",
      certificate: cert,
    });
};

export const getAttendedEvents = async (req, res) => {
  const userId = req.user._id;
  const attendedEvents = await Attendance.find({
    participant: userId,
    attended: true,
  }).populate("event", "title date location");
  res.json({ events: attendedEvents.map((a) => a.event) });
};

export const issueCertificate = async (req, res) => {
  const { eventId, participantId, certificateUrl, feePaid = false } = req.body;
  const cert = await Certificate.findOneAndUpdate(
    { event: eventId, participant: participantId },
    { certificateUrl, feePaid },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.status(201).json({ certificate: cert });
};

export const myCertificates = async (req, res) => {
  try {
    const certificates = await Certificate.find({ participant: req.user._id })
      .populate("event", "title date venue")
      .populate("uploadedBy", "username fullName")
      .sort({ issuedOn: -1 });
    res.json({ certificates });
  } catch (error) {
    console.error("Error fetching certificates:", error);
    res.status(500).json({ message: "Failed to fetch certificates" });
  }
};

// Upload certificate for participant (organizer function)
export const uploadCertificateForParticipant = async (req, res) => {
  try {
    const { eventId, participantId } = req.body;
    const organizerId = req.user._id;

    // Validate inputs
    if (!eventId || !participantId) {
      return res
        .status(400)
        .json({ message: "Event ID and Participant ID are required" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Certificate file is required" });
    }

    // Verify the event belongs to the organizer
    const event = await Event.findOne({ _id: eventId, organizer: organizerId });
    if (!event) {
      return res
        .status(403)
        .json({
          message: "You can only upload certificates for your own events",
        });
    }

    // Verify the participant is registered and attended the event
    const registration = await Registration.findOne({
      event: eventId,
      participant: participantId,
      status: "approved",
    });

    if (!registration) {
      return res
        .status(404)
        .json({
          message: "Participant not found or not approved for this event",
        });
    }

    // Check if participant attended (optional - organizers can decide)
    const attendance = await Attendance.findOne({
      event: eventId,
      participant: participantId,
      attended: true,
    });

    // Create file URL (adjust based on your server setup)
    const fileUrl = `/uploads/certificates/${req.file.filename}`;

    // Check if certificate already exists
    let certificate = await Certificate.findOne({
      event: eventId,
      participant: participantId,
    });

    if (certificate) {
      // Update existing certificate
      // Delete old file if exists
      if (
        certificate.certificateUrl &&
        fs.existsSync(
          path.join(
            process.cwd(),
            "uploads",
            "certificates",
            path.basename(certificate.certificateUrl)
          )
        )
      ) {
        fs.unlinkSync(
          path.join(
            process.cwd(),
            "uploads",
            "certificates",
            path.basename(certificate.certificateUrl)
          )
        );
      }

      certificate.certificateUrl = fileUrl;
      certificate.originalFilename = req.file.originalname;
      certificate.uploadedBy = organizerId;
      certificate.fileSize = req.file.size;
      certificate.mimeType = req.file.mimetype;
      certificate.status = "available";
      certificate.issuedOn = new Date();
      await certificate.save();
    } else {
      // Create new certificate
      certificate = await Certificate.create({
        event: eventId,
        participant: participantId,
        certificateUrl: fileUrl,
        originalFilename: req.file.originalname,
        uploadedBy: organizerId,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        status: "available",
        feePaid: false, // Default to false since payment not implemented
      });
    }

    // Update registration with certificate reference
    await Registration.findByIdAndUpdate(registration._id, {
      certificate: certificate._id,
    });

    // Create notification for participant
    try {
      await Notification.create({
        recipient: participantId,
        title: "Certificate Available",
        message: `Your certificate for "${event.title}" is now available for download.`,
        type: "certificate",
        relatedEntity: "Certificate",
        relatedEntityId: certificate._id,
      });
    } catch (notifError) {
      console.error("Error creating notification:", notifError);
      // Don't fail the request if notification creation fails
    }

    // Populate the response
    await certificate.populate("event", "title date venue");
    await certificate.populate("participant", "username fullName email");
    await certificate.populate("uploadedBy", "username fullName");

    res.status(201).json({
      success: true,
      message: "Certificate uploaded successfully",
      certificate,
    });
  } catch (error) {
    console.error("Error uploading certificate:", error);

    // Clean up uploaded file on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({ message: "Failed to upload certificate" });
  }
};

// Get certificates for an event (organizer function)
export const getEventCertificates = async (req, res) => {
  try {
    const { eventId } = req.params;
    const organizerId = req.user._id;

    // Verify the event belongs to the organizer or user is admin
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (
      req.user.role !== "admin" &&
      event.organizer.toString() !== organizerId.toString()
    ) {
      return res
        .status(403)
        .json({
          message: "You can only view certificates for your own events",
        });
    }

    const certificates = await Certificate.find({ event: eventId })
      .populate("participant", "username fullName email")
      .populate("uploadedBy", "username fullName")
      .sort({ issuedOn: -1 });

    res.json({ certificates });
  } catch (error) {
    console.error("Error fetching event certificates:", error);
    res.status(500).json({ message: "Failed to fetch certificates" });
  }
};

// Download certificate
export const downloadCertificate = async (req, res) => {
  try {
    const { certificateId } = req.params;
    const userId = req.user._id;

    const certificate = await Certificate.findById(certificateId)
      .populate("event", "title")
      .populate("participant", "username fullName");

    if (!certificate) {
      return res.status(404).json({ message: "Certificate not found" });
    }

    // Check permissions
    const isParticipant =
      certificate.participant._id.toString() === userId.toString();
    const isOrganizer =
      req.user.role === "organizer" &&
      certificate.event.organizer &&
      certificate.event.organizer.toString() === userId.toString();
    const isAdmin = req.user.role === "admin";

    if (!isParticipant && !isOrganizer && !isAdmin) {
      return res.status(403).json({ message: "Access denied" });
    }

    const filePath = path.join(
      process.cwd(),
      "uploads",
      "certificates",
      path.basename(certificate.certificateUrl)
    );

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "Certificate file not found" });
    }

    // Set appropriate headers
    res.setHeader(
      "Content-Type",
      certificate.mimeType || "application/octet-stream"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${certificate.originalFilename || "certificate"}"`
    );

    // Send file
    res.sendFile(filePath);
  } catch (error) {
    console.error("Error downloading certificate:", error);
    res.status(500).json({ message: "Failed to download certificate" });
  }
};

// Get registrations for certificate upload (organizer function)
export const getRegistrationsForCertificates = async (req, res) => {
  try {
    const { eventId } = req.params;
    const organizerId = req.user._id;

    // Verify the event belongs to the organizer
    const event = await Event.findOne({ _id: eventId, organizer: organizerId });
    if (!event) {
      return res
        .status(403)
        .json({
          message: "You can only manage certificates for your own events",
        });
    }

    // Get approved registrations with attendance and certificate info
    const registrations = await Registration.find({
      event: eventId,
      status: "approved",
    })
      .populate("participant", "username fullName email")
      .populate("certificate")
      .sort({ registeredOn: -1 });
    
    console.log(`Found ${registrations.length} approved registrations for event ${eventId}`);
    
    if (registrations.length === 0) {
      return res.json({
        registrations: [],
        event: {
          _id: event._id,
          title: event.title,
          date: event.date,
          venue: event.venue,
        },
      });
    }

    // Add attendance information
    const registrationsWithAttendance = await Promise.all(
      registrations.map(async (reg) => {
        try {
          const attendance = await Attendance.findOne({
            event: eventId,
            participant: reg.participant._id,
          });

          return {
            ...reg.toObject(),
            attendance: attendance ? attendance.attended : null,
          };
        } catch (error) {
          console.error(`Error fetching attendance for participant ${reg.participant._id}:`, error);
          return {
            ...reg.toObject(),
            attendance: null,
          };
        }
      })
    );

    res.json({
      registrations: registrationsWithAttendance,
      event: {
        _id: event._id,
        title: event.title,
        date: event.date,
        venue: event.venue,
      },
    });
  } catch (error) {
    console.error("Error fetching registrations for certificates:", error);
    res.status(500).json({ message: "Failed to fetch registrations" });
  }
};
