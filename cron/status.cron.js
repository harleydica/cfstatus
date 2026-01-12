const cron = require("node-cron");
const { fetchIndonesiaStatus } = require("../services/cloudflare.service");
const { loadJSON, saveJSON } = require("../utils/storage");
const { sendEmail } = require("../email/mailer");

const STATUS_FILE = "storage/last-status.json";

function startStatusCron() {
  cron.schedule("*/5 * * * *", async () => {
    try {
      const current = await fetchIndonesiaStatus();
      const last = loadJSON(STATUS_FILE);
      const changes = [];

      for (const c of current) {
        if (last[c.id] && last[c.id] !== c.status) {
          changes.push(`<li><b>${c.name}</b>: ${last[c.id]} → ${c.status}</li>`);
        }
        last[c.id] = c.status;
      }

      if (changes.length) {
        await sendEmail(
          "⚠️ Cloudflare Indonesia Status Change",
          `<ul>${changes.join("")}</ul>`
        );
      }

      saveJSON(STATUS_FILE, last);
    } catch (e) {
      console.error("STATUS CRON ERROR:", e.message);
    }
  });
}

module.exports = { startStatusCron };
