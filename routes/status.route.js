const router = require("express").Router();
const { fetchIndonesiaStatus } = require("../services/cloudflare.service");

router.get("/status", async (req, res) => {
  res.json(await fetchIndonesiaStatus());
});

module.exports = router;
