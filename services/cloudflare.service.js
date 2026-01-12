const axios = require("axios");
const { cloudflare } = require("../config/config");

async function fetchIndonesiaStatus() {
  const res = await axios.get(cloudflare.summaryUrl, { timeout: 15000 });
  return (res.data.components || []).filter(c =>
    c?.name?.includes("Indonesia")
  );
}

async function fetchUpcomingIndonesiaMaintenance() {
  const res = await axios.get(cloudflare.upcomingMaintUrl, { timeout: 15000 });
  const maints = res.data.scheduled_maintenances || [];

  return maints.filter(m => {
    const byUpdate = m.incident_updates?.some(u =>
      u.affected_components?.some(ac =>
        ac.name?.toLowerCase().includes("indonesia")
      )
    );
    const byComponent = m.components?.some(c =>
      c.name?.toLowerCase().includes("indonesia")
    );
    return byUpdate || byComponent;
  });
}

module.exports = {
  fetchIndonesiaStatus,
  fetchUpcomingIndonesiaMaintenance,
};
