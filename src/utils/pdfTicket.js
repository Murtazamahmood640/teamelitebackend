import QRCode from "qrcode";

/**
 * Generate PDF ticket for registration
 * @param {Object} registration - Registration object with event and participant details
 * @returns {Buffer} PDF buffer
 */
export const generatePDFTicket = async (registration) => {
  try {
    const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");

    // Create a new PDF document
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([600, 800]);
    const { width, height } = page.getSize();

    // Embed fonts
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBoldFont = await pdfDoc.embedFont(
      StandardFonts.HelveticaBold
    );

    // Colors
    const primaryColor = rgb(0.5, 0.2, 0.8); // Purple
    const secondaryColor = rgb(0.2, 0.6, 0.9); // Blue
    const textColor = rgb(0.1, 0.1, 0.1); // Dark gray
    const lightGray = rgb(0.9, 0.9, 0.9);

    // Header background
    page.drawRectangle({
      x: 0,
      y: height - 120,
      width: width,
      height: 120,
      color: primaryColor,
    });

    // Title
    page.drawText("EVENT TICKET", {
      x: 50,
      y: height - 60,
      size: 36,
      font: helveticaBoldFont,
      color: rgb(1, 1, 1),
    });

    // Subtitle
    page.drawText("Digital Entry Pass", {
      x: 50,
      y: height - 90,
      size: 16,
      font: helveticaFont,
      color: rgb(0.9, 0.9, 0.9),
    });

    // Event Information Section
    let yPosition = height - 180;

    // Event Title
    page.drawText("Event Details", {
      x: 50,
      y: yPosition,
      size: 18,
      font: helveticaBoldFont,
      color: primaryColor,
    });

    yPosition -= 40;

    // Event Name
    page.drawText(registration.event.title, {
      x: 50,
      y: yPosition,
      size: 24,
      font: helveticaBoldFont,
      color: textColor,
      maxWidth: 500,
    });

    yPosition -= 40;

    // Event Details
    const eventDetails = [
      {
        label: "Date:",
        value: new Date(registration.event.date).toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
      },
      { label: "Time:", value: registration.event.time || "TBD" },
      { label: "Venue:", value: registration.event.venue || "TBD" },
      { label: "Category:", value: registration.event.category || "General" },
    ];

    eventDetails.forEach((detail) => {
      page.drawText(detail.label, {
        x: 50,
        y: yPosition,
        size: 12,
        font: helveticaBoldFont,
        color: textColor,
      });

      page.drawText(detail.value, {
        x: 120,
        y: yPosition,
        size: 12,
        font: helveticaFont,
        color: textColor,
        maxWidth: 400,
      });

      yPosition -= 25;
    });

    // Participant Information Section
    yPosition -= 20;

    page.drawText("Participant Details", {
      x: 50,
      y: yPosition,
      size: 18,
      font: helveticaBoldFont,
      color: primaryColor,
    });

    yPosition -= 40;

    const participantDetails = [
      {
        label: "Name:",
        value:
          registration.participant.fullName ||
          registration.participant.username,
      },
      { label: "Email:", value: registration.participant.email },
      {
        label: "Registration ID:",
        value: registration._id.toString().substring(0, 8).toUpperCase(),
      },
      {
        label: "Seat Number:",
        value: `SEAT-${(Math.floor(Math.random() * 1000) + 1)
          .toString()
          .padStart(3, "0")}`,
      },
      {
        label: "Registration Date:",
        value: new Date(
          registration.registeredOn || registration.createdAt
        ).toLocaleDateString(),
      },
      { label: "Status:", value: registration.status.toUpperCase() },
    ];

    participantDetails.forEach((detail) => {
      page.drawText(detail.label, {
        x: 50,
        y: yPosition,
        size: 12,
        font: helveticaBoldFont,
        color: textColor,
      });

      page.drawText(detail.value, {
        x: 150,
        y: yPosition,
        size: 12,
        font: helveticaFont,
        color: textColor,
        maxWidth: 400,
      });

      yPosition -= 25;
    });

    // QR Code Section
    try {
      const qrData = JSON.stringify({
        eventId: registration.event._id,
        participantId: registration.participant._id,
        registrationId: registration._id,
        timestamp: Date.now(),
      });

      const qrCodeDataURL = await QRCode.toDataURL(qrData, {
        width: 150,
        margin: 1,
        color: {
          dark: "#000000",
          light: "#FFFFFF",
        },
      });

      // Convert data URL to base64
      const qrImageBytes = qrCodeDataURL.split(",")[1];
      const qrImage = await pdfDoc.embedPng(
        Buffer.from(qrImageBytes, "base64")
      );

      // Draw QR code
      page.drawImage(qrImage, {
        x: width - 200,
        y: yPosition - 50,
        width: 120,
        height: 120,
      });

      // QR Code label
      page.drawText("Scan for Verification", {
        x: width - 200,
        y: yPosition - 70,
        size: 10,
        font: helveticaFont,
        color: textColor,
      });
    } catch (error) {
      console.error("Error generating QR code:", error);
    }

    // Important Information Section
    yPosition -= 100;

    // Important info box
    page.drawRectangle({
      x: 40,
      y: yPosition - 100,
      width: width - 80,
      height: 120,
      color: lightGray,
      borderColor: secondaryColor,
      borderWidth: 2,
    });

    page.drawText("Important Information", {
      x: 50,
      y: yPosition - 20,
      size: 14,
      font: helveticaBoldFont,
      color: primaryColor,
    });

    const importantInfo = [
      "• Please bring a valid ID for verification",
      "• Arrive 15 minutes before the event starts",
      "• This ticket is non-transferable and non-refundable",
      "• Keep this ticket safe and present it at the venue",
      "• For queries, contact the event organizer",
    ];

    let infoY = yPosition - 45;
    importantInfo.forEach((info) => {
      page.drawText(info, {
        x: 55,
        y: infoY,
        size: 10,
        font: helveticaFont,
        color: textColor,
      });
      infoY -= 15;
    });

    // Footer
    page.drawText("Generated by Event Management System", {
      x: 50,
      y: 30,
      size: 10,
      font: helveticaFont,
      color: rgb(0.5, 0.5, 0.5),
    });

    page.drawText(`Generated on: ${new Date().toLocaleString()}`, {
      x: width - 250,
      y: 30,
      size: 10,
      font: helveticaFont,
      color: rgb(0.5, 0.5, 0.5),
    });

    // Save PDF
    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  } catch (error) {
    console.error("Error generating PDF ticket:", error);
    throw new Error("Failed to generate PDF ticket");
  }
};
