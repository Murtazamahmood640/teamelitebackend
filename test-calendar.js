// Test script to verify Google Calendar API setup
import GoogleCalendarService from "../src/services/googleCalendarService.js";
import dotenv from "dotenv";

dotenv.config();

async function testCalendarSetup() {
  console.log("🔧 Testing Google Calendar API setup...");

  // Check environment variables
  console.log("📋 Checking environment variables:");
  console.log(
    "✓ CALENDAR_CLIENTID:",
    process.env.CALENDAR_CLIENTID ? "Set" : "❌ Missing"
  );
  console.log(
    "✓ CALENDAR_CLIENT_SECRET:",
    process.env.CALENDAR_CLIENT_SECRET ? "Set" : "❌ Missing"
  );

  if (!process.env.CALENDAR_CLIENTID || !process.env.CALENDAR_CLIENT_SECRET) {
    console.error("❌ Missing required environment variables");
    process.exit(1);
  }

  try {
    // Initialize calendar service
    const calendarService = new GoogleCalendarService();
    console.log("✅ Google Calendar Service initialized successfully");

    // Generate auth URL
    const authUrl = calendarService.getAuthUrl();
    console.log("✅ Auth URL generated successfully");
    console.log("🔗 Authorization URL:", authUrl);

    console.log("\n🎉 Google Calendar API setup is working correctly!");
    console.log("\n📝 Next steps:");
    console.log("1. Start the backend server: npm start");
    console.log("2. Start the frontend server: npm run dev");
    console.log("3. Navigate to /tickets in the frontend");
    console.log('4. Click "Connect Google Calendar" to authorize');
  } catch (error) {
    console.error("❌ Error testing Google Calendar setup:", error);
    process.exit(1);
  }
}

testCalendarSetup();
