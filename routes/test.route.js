const router = require("express").Router();
const {
  fetchIndonesiaStatus,
  fetchUpcomingIndonesiaMaintenance,
} = require("../services/cloudflare.service");
const { sendEmail } = require("../email/mailer");
const { renderDaily } = require("../email/templates");

const TEST_API_KEY = process.env.TEST_API_KEY || "";

function requireApiKey(req, res, next) {
  const headerKey = req.get("x-api-key");
  const queryKey = req.query.api_key;
  const authHeader = req.get("authorization") || "";
  const bearerKey = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  const provided = headerKey || queryKey || bearerKey || "";

  if (!TEST_API_KEY) {
    console.error("TEST_API_KEY not set in environment; rejecting request");
    return res.status(500).json({ error: "Server misconfigured" });
  }

  if (provided !== TEST_API_KEY) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  next();
}

router.get("/test-email", requireApiKey, async (req, res) => {
  const statuses = await fetchIndonesiaStatus();
  const maints = await fetchUpcomingIndonesiaMaintenance();

  const html = renderDaily(statuses, maints, "TEST EMAIL");

  await sendEmail("🧪 [TEST] Cloudflare Indonesia Daily Status", html);
  res.json({ status: "OK" });
});

module.exports = router;
