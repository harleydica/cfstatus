require("dotenv").config();

module.exports = {
  port: process.env.PORT || 3000,
  timezone: process.env.TZ || "Asia/Jakarta",

  cloudflare: {
    summaryUrl: process.env.CF_SUMMARY_URL,
    upcomingMaintUrl: process.env.CF_UPCOMING_MAINT_URL,
  },

  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === "true",
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM,
    to: process.env.SMTP_TO,
  },
};
