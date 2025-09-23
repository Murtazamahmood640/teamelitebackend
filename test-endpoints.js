import fetch from "node-fetch";

async function testEndpoints() {
  console.log("🧪 Testing API endpoints...");

  try {
    // Test base endpoint
    console.log("Testing base endpoint...");
    const baseResponse = await fetch("http://localhost:3000/");
    const baseData = await baseResponse.json();
    console.log("✅ Base endpoint:", baseData);
  } catch (error) {
    console.log("❌ Base endpoint failed:", error.message);
  }

  try {
    // Test calendar health endpoint
    console.log("Testing calendar health endpoint...");
    const calendarResponse = await fetch(
      "http://localhost:3000/api/calendar/health"
    );
    const calendarData = await calendarResponse.json();
    console.log("✅ Calendar health:", calendarData);
  } catch (error) {
    console.log("❌ Calendar health failed:", error.message);
  }
}

testEndpoints();
