const cron = require("node-cron");
const { fetchUpcomingIndonesiaMaintenance } = require("../services/cloudflare.service");
const { loadJSON, saveJSON } = require("../utils/storage");
const { sendEmail } = require("../email/mailer");

const MAINT_FILE = "storage/last-maintenance.json";

function startMaintenanceCron() {
  cron.schedule("*/30 * * * *", async () => {
    try {
      const current = await fetchUpcomingIndonesiaMaintenance();
      const last = loadJSON(MAINT_FILE);
      const alerts = [];

      for (const m of current) {
        if (last[m.id]) continue;

        // SOURCE OF TRUTH
        const update = m.incident_updates?.[0];
        const description = update?.body || "No description provided.";

        alerts.push(`
          <li>
            <b>${m.name}</b><br>
            <b>Schedule:</b><br>
            ${new Date(m.scheduled_for).toLocaleString("id-ID")}
            →
            ${new Date(m.scheduled_until).toLocaleString("id-ID")}
            <br><br>
            <pre style="white-space:pre-wrap;background:#f5f5f5;padding:10px;border-radius:6px;">
${description}
            </pre>
            <a href="${m.shortlink}">Detail</a>
          </li>
        `);

        last[m.id] = {
          notified_at: new Date().toISOString(),
          scheduled_for: m.scheduled_for,
          scheduled_until: m.scheduled_until,
        };
      }

      if (alerts.length) {
        await sendEmail(
          "🛠️ Cloudflare Indonesia Upcoming Maintenance",
          `<ul>${alerts.join("")}</ul>`
        );
      }

      saveJSON(MAINT_FILE, last);
    } catch (e) {
      console.error("MAINT CRON ERROR:", e.message);
    }
  });
}

module.exports = { startMaintenanceCron };
