const cron = require("node-cron");
const { timezone } = require("../config/config");
const {
  fetchIndonesiaStatus,
  fetchUpcomingIndonesiaMaintenance,
} = require("../services/cloudflare.service");
const { sendEmail } = require("../email/mailer");
const { renderDaily } = require("../email/templates");

function startDailyCron() {
  cron.schedule(
    "0 4 * * *",
    async () => {
      try {
        const statuses = await fetchIndonesiaStatus();
        const maints = await fetchUpcomingIndonesiaMaintenance();

        const html = renderDaily(
          statuses,
          maints,
          `Generated at ${new Date().toLocaleString("id-ID")}`
        );

        await sendEmail(
          "☀️ Cloudflare Indonesia Daily Status – 04:00 WIB",
          html
        );
      } catch (e) {
        console.error("DAILY CRON ERROR:", e.message);
      }
    },
    { timezone }
  );
}

module.exports = { startDailyCron };
