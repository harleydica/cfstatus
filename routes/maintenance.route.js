const router = require("express").Router();
const { fetchUpcomingIndonesiaMaintenance } = require("../services/cloudflare.service");

router.get("/maintenance", async (req, res) => {
  try {
    const data = await fetchUpcomingIndonesiaMaintenance();

    const mapped = (data || []).map((m) => {
      const update = m.incident_updates?.[0];

      return {
        title: m.name || "Scheduled Maintenance",
        description: update?.body || "",   // ⬅️ SOURCE OF TRUTH
        scheduled_for: m.scheduled_for || null,
        scheduled_until: m.scheduled_until || null,
        shortlink: m.shortlink || "#",
        affected_components:
          update?.affected_components?.map((c) => c.name) || [],
      };
    });

    res.json(mapped);
  } catch (err) {
    console.error("Failed to fetch maintenance:", err);
    res.status(500).json([]);
  }
});

module.exports = router;
