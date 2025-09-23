import axios from "axios";

const BASE_URL = "http://localhost:3000";

async function testEndpoint(url, description, options = {}) {
  try {
    console.log(`\n🧪 Testing: ${description}`);
    console.log(`📡 URL: ${url}`);

    const response = await axios({
      url,
      method: options.method || "GET",
      headers: options.headers || {},
      ...options,
    });

    console.log(`✅ Status: ${response.status}`);
    console.log(`📄 Response:`, JSON.stringify(response.data, null, 2));
    return true;
  } catch (error) {
    console.log(`❌ Error: ${error.response?.status || "Network Error"}`);
    console.log(`📄 Message:`, error.response?.data || error.message);
    return false;
  }
}

async function runTests() {
  console.log("🚀 EventSphere API Endpoint Testing\n");

  const tests = [
    // Basic endpoints
    { url: `${BASE_URL}/`, description: "Base API endpoint" },
    {
      url: `${BASE_URL}/api/calendar/health`,
      description: "Calendar service health",
    },
    {
      url: `${BASE_URL}/api/calendar/info`,
      description: "Calendar integration info",
    },

    // Test with sample registration ID (will fail without auth, but should show route exists)
    {
      url: `${BASE_URL}/api/calendar/download/test123`,
      description: "Calendar download endpoint (should require auth)",
    },
    {
      url: `${BASE_URL}/api/registrations/test123/ticket`,
      description: "ICS ticket download (should require auth)",
    },
    {
      url: `${BASE_URL}/api/registrations/test123/ticket-pdf`,
      description: "PDF ticket download (should require auth)",
    },
  ];

  let passed = 0;
  let total = tests.length;

  for (const test of tests) {
    const success = await testEndpoint(
      test.url,
      test.description,
      test.options
    );
    if (success) passed++;
  }

  console.log(`\n📊 Test Results: ${passed}/${total} endpoints accessible`);

  if (passed === 0) {
    console.log("❌ Server appears to be down or not responding");
  } else if (passed < total) {
    console.log("⚠️  Some endpoints may need authentication or have issues");
  } else {
    console.log("✅ All basic endpoints are working!");
  }
}

runTests().catch(console.error);
