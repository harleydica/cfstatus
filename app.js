require("dotenv").config(); // HARUS PALING ATAS

const express = require("express");
const { port } = require("./config/config");

const { startStatusCron } = require("./cron/status.cron");
const { startMaintenanceCron } = require("./cron/maintenance.cron");
let startDailyCron = () => {};
try {
  const daily = require("./cron/daily.cron");
  if (daily && typeof daily.startDailyCron === "function") {
    startDailyCron = daily.startDailyCron;
  }
} catch (err) {
  console.error("⚠️  Failed to load daily cron, continuing without it:", err.message);
}

const app = express();
app.use(express.static("public"));

app.use("/api", require("./routes/status.route"));
app.use("/api", require("./routes/maintenance.route"));
app.use("/api", require("./routes/test.route"));

startStatusCron();
startMaintenanceCron();
startDailyCron();

app.listen(port, () => {
  console.log(`✅ Server running at http://localhost:${port}`);
});