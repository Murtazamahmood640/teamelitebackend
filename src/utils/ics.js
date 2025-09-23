export function buildICS({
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

  return lines.join("\r\n");
}

function escapeICal(str = "") {
  return String(str)
    .replace(/\\/g, "\\\\") // Escape backslashes first
    .replace(/,/g, "\\,") // Escape commas
    .replace(/;/g, "\\;") // Escape semicolons
    .replace(/\n/g, "\\n") // Escape newlines
    .replace(/\r/g, "") // Remove carriage returns
    .substring(0, 1000); // Limit length for compatibility
}
