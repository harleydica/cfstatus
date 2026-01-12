const router = require("express").Router();
const {
  fetchIndonesiaStatus,
  fetchUpcomingIndonesiaMaintenance,
} = require("../services/cloudflare.service");
const { sendEmail } = require("../email/mailer");
const { renderDaily } = require("../email/templates");

router.get("/test-email", async (req, res) => {
  const statuses = await fetchIndonesiaStatus();
  const maints = await fetchUpcomingIndonesiaMaintenance();

  const html = renderDaily(statuses, maints, "TEST EMAIL");

  await sendEmail("🧪 [TEST] Cloudflare Indonesia Daily Status", html);
  res.json({ status: "OK" });
});

module.exports = router;
