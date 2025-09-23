console.log("🚀 Starting backend server...");
console.log("📋 Environment check:");
console.log("- NODE_ENV:", process.env.NODE_ENV || "development");
console.log("- PORT:", process.env.PORT || 3000);
console.log("- MONGODB_URI:", process.env.MONGODB_URI ? "Set" : "Missing");
console.log(
  "- CALENDAR_CLIENTID:",
  process.env.CALENDAR_CLIENTID ? "Set" : "Missing"
);
console.log(
  "- CALENDAR_CLIENT_SECRET:",
  process.env.CALENDAR_CLIENT_SECRET ? "Set" : "Missing"
);

try {
  await import("./app.js");
  console.log("✅ Server started successfully");
} catch (error) {
  console.error("❌ Server startup failed:", error);
  process.exit(1);
}
