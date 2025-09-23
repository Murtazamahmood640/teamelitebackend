import { Router } from "express";
import { authorize, protect } from "../middlewares/auth.js";
import { uploadCertificate } from "../middlewares/upload.js";
import {
  issueCertificate,
  myCertificates,
  requestCertificate,
  getAttendedEvents,
  uploadCertificateForParticipant,
  getEventCertificates,
  downloadCertificate,
  getRegistrationsForCertificates,
} from "../controllers/certificate.controller.js";

const r = Router();

// Participant routes
r.post("/request", protect, requestCertificate);
r.get("/attended-events", protect, getAttendedEvents);
r.get("/me", protect, myCertificates);
r.get("/:certificateId/download", protect, downloadCertificate);

// Organizer routes
r.post(
  "/upload",
  protect,
  authorize("organizer", "admin"),
  uploadCertificate,
  uploadCertificateForParticipant
);
r.get(
  "/event/:eventId",
  protect,
  authorize("organizer", "admin"),
  getEventCertificates
);
r.get(
  "/event/:eventId/registrations",
  protect,
  authorize("organizer", "admin"),
  getRegistrationsForCertificates
);

// Legacy route (keep for backward compatibility)
r.post("/", protect, authorize("organizer", "admin"), issueCertificate);

export default r;
