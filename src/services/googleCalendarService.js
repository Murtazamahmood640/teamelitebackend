import { google } from "googleapis";
import dotenv from "dotenv";

dotenv.config();

class GoogleCalendarService {
  constructor() {
    console.log("🔍 Initializing Google Calendar Service...");
    console.log(
      "🔑 Client ID:",
      process.env.CALENDAR_CLIENTID?.substring(0, 10) + "..."
    );
    console.log(
      "🔑 Client Secret exists:",
      !!process.env.CALENDAR_CLIENT_SECRET
    );
    console.log("🌐 Frontend URL:", process.env.FRONTEND_URL);

    try {
      this.oauth2Client = new google.auth.OAuth2(
        process.env.CALENDAR_CLIENTID,
        process.env.CALENDAR_CLIENT_SECRET,
        "http://localhost:3000/api/calendar/callback" // Backend callback URL
      );

      this.calendar = google.calendar({
        version: "v3",
        auth: this.oauth2Client,
      });
      console.log(
        "✅ Google Calendar Service constructor completed successfully"
      );
    } catch (error) {
      console.error("❌ Error in Google Calendar Service constructor:", error);
      throw error;
    }
  }

  // Generate authorization URL
  getAuthUrl(userId = null) {
    console.log("🔗 Generating auth URL for user:", userId);

    const scopes = [
      "https://www.googleapis.com/auth/calendar",
      "https://www.googleapis.com/auth/calendar.events",
    ];

    const authUrlParams = {
      access_type: "offline",
      scope: scopes,
      prompt: "consent",
    };

    // Add state parameter if userId is provided
    if (userId) {
      authUrlParams.state = userId;
      console.log("🏷️ Added state parameter:", userId);
    }

    console.log("⚙️ Auth URL parameters:", authUrlParams);
    const authUrl = this.oauth2Client.generateAuthUrl(authUrlParams);
    console.log("✅ Generated auth URL:", authUrl);

    return authUrl;
  }

  // Set credentials from authorization code
  async setCredentials(code) {
    try {
      const { tokens } = await this.oauth2Client.getToken(code);
      this.oauth2Client.setCredentials(tokens);
      return tokens;
    } catch (error) {
      console.error("Error setting credentials:", error);
      throw error;
    }
  }

  // Set credentials from stored tokens
  setStoredCredentials(tokens) {
    this.oauth2Client.setCredentials(tokens);
  }

  // Create calendar event
  async createEvent(eventDetails) {
    try {
      const event = {
        summary: eventDetails.title,
        description: eventDetails.description,
        location: eventDetails.venue,
        start: {
          dateTime: eventDetails.startDateTime,
          timeZone: "UTC",
        },
        end: {
          dateTime: eventDetails.endDateTime,
          timeZone: "UTC",
        },
        attendees: eventDetails.attendees || [],
        reminders: {
          useDefault: false,
          overrides: [
            { method: "email", minutes: 24 * 60 }, // 1 day before
            { method: "popup", minutes: 30 }, // 30 minutes before
          ],
        },
        colorId: "5", // Orange color for events
      };

      const response = await this.calendar.events.insert({
        calendarId: "primary",
        resource: event,
      });

      return response.data;
    } catch (error) {
      console.error("Error creating calendar event:", error);
      throw error;
    }
  }

  // Get user's calendar list
  async getCalendarList() {
    try {
      const response = await this.calendar.calendarList.list();
      return response.data.items;
    } catch (error) {
      console.error("Error fetching calendar list:", error);
      throw error;
    }
  }

  // Check if tokens are valid
  async validateTokens() {
    try {
      await this.calendar.calendarList.list();
      return true;
    } catch (error) {
      return false;
    }
  }

  // Refresh access token
  async refreshTokens() {
    try {
      const { credentials } = await this.oauth2Client.refreshAccessToken();
      this.oauth2Client.setCredentials(credentials);
      return credentials;
    } catch (error) {
      console.error("Error refreshing tokens:", error);
      throw error;
    }
  }
}

export default GoogleCalendarService;
