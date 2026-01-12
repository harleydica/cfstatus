const cron = require("node-cron");
const { fetchIndonesiaStatus } = require("../services/cloudflare.service");
const { loadJSON, saveJSON } = require("../utils/storage");
const { sendEmail } = require("../email/mailer");
const fs = require("fs");
const path = require("path");

const STATUS_FILE = "storage/last-status.json";

/* =========================
   Ensure storage directory
========================= */
function ensureStorageDir() {
  const dir = path.dirname(STATUS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log("[status.cron] storage directory created:", dir);
  }
}

/* =========================
   Start Status Cron
========================= */
function startStatusCron() {
  ensureStorageDir();

  console.log("[status.cron] scheduling status cron (every 5 minutes)");

  cron.schedule("*/5 * * * *", async () => {
    console.log("[status.cron] running status check...");

    try {
      const current = await fetchIndonesiaStatus();

      if (!Array.isArray(current)) {
        console.warn("[status.cron] invalid status payload");
        return;
      }

      let last = loadJSON(STATUS_FILE);
      if (!last || typeof last !== "object") last = {};

      const changes = [];

      for (const c of current) {
        if (!c || !c.id || !c.status) continue;

        const prev = last[c.id];

        // NORMAL MODE: kirim email kalau status BERUBAH
        if (prev && prev !== c.status) {
          changes.push(`
            <li>
              <b>${c.name}</b><br>
              ${prev} → <b>${c.status}</b>
            </li>
          `);
        }

        // Update snapshot
        last[c.id] = c.status;
      }

      /* =========================
         TEST MODE (optional)
         set in .env:
         TEST_FORCE_STATUS=true
      ========================= */
      if (process.env.TEST_FORCE_STATUS === "true") {
        changes.push(`
          <li>
            <b>TEST MODE</b><br>
            Forced status alert for testing
          </li>
        `);
        console.log("[status.cron] TEST_FORCE_STATUS enabled");
      }

      /* =========================
         Send Email if needed
      ========================= */
      if (changes.length) {
        console.log("[status.cron] status changes detected, sending email...");

        const subject = "⚠️ Cloudflare Indonesia Status Change";
        const html = `
          <h2>Cloudflare Indonesia Status Alert</h2>
          <p>The following status changes were detected:</p>
          <ul>${changes.join("")}</ul>
          <hr>
          <small>Generated at ${new Date().toLocaleString("id-ID")}</small>
        `;

        await sendEmail(subject, html);
        console.log("[status.cron] status email sent");
      } else {
        console.log("[status.cron] no status changes");
      }

      saveJSON(STATUS_FILE, last);
    } catch (err) {
      console.error("[status.cron] ERROR:", err.message || err);
    }
  });
}

module.exports = { startStatusCron };
