const express = require("express");
const axios = require("axios");
const nodemailer = require("nodemailer");
const cron = require("node-cron");
const fs = require("fs");

const app = express();
const PORT = 3000;

const SUMMARY_URL = "https://www.cloudflarestatus.com/api/v2/summary.json";
const UPCOMING_MAINT_URL =
  "https://www.cloudflarestatus.com/api/v2/scheduled-maintenances/upcoming.json";

const STATUS_FILE = "./last-status.json";
const MAINT_FILE = "./last-maintenance.json";

app.use(express.static("public"));

/* =========================
   EMAIL CONFIG
========================= */
const transporter = nodemailer.createTransport({
  host: "mail.karyasija.id",
  port: 587,
  secure: false,
  auth: {
    user: "notifier@karyasija.id",
    pass: "Admin@stembayo123",
  },
});

/* =========================
   HELPERS
========================= */
function loadJSON(file) {
  try {
    if (!fs.existsSync(file)) return {};
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    // kalau file korup, reset biar gak ngeblok
    return {};
  }
}

function saveJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

async function sendEmail(subject, html) {
  await transporter.sendMail({
    from: `"Cloudflare Monitor" <notifier@karyasija.id>`,
    to: "taufiklah87@gmail.com",
    subject,
    html,
  });
}

/* =========================
   FETCH STATUS (INDONESIA)
========================= */
async function fetchIndonesiaStatus() {
  const res = await axios.get(SUMMARY_URL, { timeout: 15000 });
  const components = res.data?.components || [];
  return components.filter((c) => c?.name?.includes("Indonesia"));
}

/* =========================
   FETCH UPCOMING MAINTENANCE (INDONESIA)
   Source of truth: scheduled_for / scheduled_until
========================= */
async function fetchUpcomingIndonesiaMaintenance() {
  const res = await axios.get(UPCOMING_MAINT_URL, { timeout: 15000 });
  const maints = res.data?.scheduled_maintenances || [];

  // Filter: cek affected_components dulu (paling konsisten)
  return maints.filter((m) => {
    const updates = m?.incident_updates || [];
    const hitAffected = updates.some((u) =>
      (u?.affected_components || []).some((ac) =>
        (ac?.name || "").toLowerCase().includes("indonesia")
      )
    );

    // fallback: beberapa payload juga punya "components" di root maintenance
    const hitComponents = (m?.components || []).some((c) =>
      (c?.name || "").toLowerCase().includes("indonesia")
    );

    return hitAffected || hitComponents;
  });
}

/* =========================
   API: STATUS
========================= */
app.get("/api/status", async (req, res) => {
  try {
    res.json(await fetchIndonesiaStatus());
  } catch (err) {
    console.error("API /api/status error:", err.message);
    res.status(500).json({ error: "Failed to fetch status" });
  }
});

/* =========================
   API: MAINTENANCE (UPCOMING)
========================= */
app.get("/api/maintenance", async (req, res) => {
  try {
    const data = await fetchUpcomingIndonesiaMaintenance();

    res.json(
      data.map((m) => ({
        id: m.id,
        title: m.name,
        status: m.status, // biasanya "scheduled"
        impact: m.impact, // biasanya "maintenance"
        scheduled_for: m.scheduled_for,
        scheduled_until: m.scheduled_until,
        shortlink: m.shortlink,
        affected_components:
          m.incident_updates?.[0]?.affected_components?.map((c) => c.name) || [],
        description: m.incident_updates?.[0]?.body || "-",
      }))
    );
  } catch (err) {
    console.error("API /api/maintenance error:", err.message);
    res.status(500).json({ error: "Failed to fetch maintenance" });
  }
});

/* =========================
   CRON: STATUS MONITOR (changes)
========================= */
cron.schedule("*/5 * * * *", async () => {
  try {
    const current = await fetchIndonesiaStatus();
    const last = loadJSON(STATUS_FILE);
    const changes = [];

    for (const c of current) {
      const prev = last[c.id];
      if (prev && prev !== c.status) {
        changes.push(`
          <li>
            <b>${c.name}</b><br>
            ${prev} → <b>${c.status}</b><br>
            Updated: ${c.updated_at}
          </li>
        `);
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
  } catch (err) {
    console.error("Status monitor error:", err.message);
  }
});

/* =========================
   CRON: MAINTENANCE MONITOR (new upcoming maint)
   anti-spam: kirim sekali per maintenance id
========================= */
cron.schedule("*/30 * * * *", async () => {
  try {
    const current = await fetchUpcomingIndonesiaMaintenance();
    const last = loadJSON(MAINT_FILE);
    const alerts = [];

    for (const m of current) {
      if (last[m.id]) continue;

      alerts.push(`
        <li>
          <b>${m.name}</b><br>
          Schedule: <b>${m.scheduled_for}</b> → <b>${m.scheduled_until}</b><br>
          <pre style="white-space:pre-wrap">${m.incident_updates?.[0]?.body || "-"}</pre>
          <a href="${m.shortlink}">Detail</a>
        </li>
      `);

      last[m.id] = {
        first_seen_at: new Date().toISOString(),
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
  } catch (err) {
    console.error("Maintenance monitor error:", err.message);
  }
});

/* =========================
   CRON: MAINTENANCE MONITOR (new upcoming maint)
   anti-spam: kirim schedule setiap jam 4 pagi
========================= */

cron.schedule(
  "0 4 * * *",
  async () => {
    try {
      const statuses = await fetchIndonesiaStatus();
      const maints = await fetchUpcomingIndonesiaMaintenance();

      const statusList = statuses.map(s =>
        `<li><b>${s.name}</b>: ${s.status}</li>`
      ).join("");

      const maintList = maints.length
        ? maints.map(m => `
            <li>
              <b>${m.name}</b><br>
              ${new Date(m.scheduled_for).toLocaleString("id-ID")}
              →
              ${new Date(m.scheduled_until).toLocaleString("id-ID")}
            </li>
          `).join("")
        : "<li>No scheduled maintenance</li>";

      const html = `
      <h2 style="color:#2ecc71;">Cloudflare Indonesia Status Alert</h2>

      <p>This is a <b>TFK Cloudflare Indonesia Daily Report</b>. No action is required.</p>

      <hr>

      <h3>Current Status Summary</h3>
      <ul>${statusList}</ul>

      <h3>Scheduled Maintenance</h3>
      <ul>${maintList}</ul>

      <pre style="background:#f5f5f5;padding:10px;border-radius:6px;">
This is a TEST email.
It uses the same template as the real alert.
Only the subject is different.
      </pre>

      <hr>

      <p style="font-size:12px;color:#666;">
        Generated at: ${new Date().toLocaleString("id-ID")}<br>
        Triggered schedule via <code>TFK Monitoring</code>
      </p>
    `;

      await sendEmail(
        "☀️ Cloudflare Indonesia Daily Status – 04:00 WIB",
        html
      );
    } catch (err) {
      console.error("DAILY EMAIL ERROR:", err.message);
    }
  },
  {
    timezone: "Asia/Jakarta"
  }
);


app.get("/api/test-email", async (req, res) => {
  try {
    const statuses = await fetchIndonesiaStatus();
    const maints = await fetchUpcomingIndonesiaMaintenance();

    const statusList = statuses.map(s =>
      `<li><b>${s.name}</b>: ${s.status}</li>`
    ).join("");

    const maintList = maints.length
      ? maints.map(m => `
          <li>
            <b>${m.name}</b><br>
            ${new Date(m.scheduled_for).toLocaleString("id-ID")}
            →
            ${new Date(m.scheduled_until).toLocaleString("id-ID")}
          </li>
        `).join("")
      : "<li>No scheduled maintenance</li>";

    const html = `
      <h2 style="color:#2ecc71;">Cloudflare Indonesia Status Alert</h2>

      <p>This is a <b>TEST notification</b>. No action is required.</p>

      <hr>

      <h3>Current Status Summary</h3>
      <ul>${statusList}</ul>

      <h3>Scheduled Maintenance</h3>
      <ul>${maintList}</ul>

      <pre style="background:#f5f5f5;padding:10px;border-radius:6px;">
This is a TEST email.
It uses the same template as the real alert.
Only the subject is different.
      </pre>

      <hr>

      <p style="font-size:12px;color:#666;">
        Generated at: ${new Date().toLocaleString("id-ID")}<br>
        Triggered manually via <code>/api/test-email</code>
      </p>
    `;

    await sendEmail(
      "🧪 [TEST] Cloudflare Indonesia Daily Status",
      html
    );

    res.json({ status: "OK", message: "Test email sent with REAL data" });
  } catch (err) {
    console.error("TEST EMAIL ERROR:", err.message);
    res.status(500).json({ status: "FAILED", error: err.message });
  }
});




app.listen(PORT, () => {
  console.log(`✅ Running at http://localhost:${PORT}`);
});
