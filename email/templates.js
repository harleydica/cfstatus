function renderDaily(statuses, maints, note) {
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

  return `
      <h2 style="color:#2ecc71;">TFK Cloudflare Indonesia Status Alert</h2>

      <p>This is a <b>Internal notification</b>. No action is required.</p>

      <hr>

      <h3>Current Status Summary</h3>
      <ul>${statusList}</ul>

      <h3>Scheduled Maintenance</h3>
      <ul>${maintList}</ul>

      <pre style="background:#f5f5f5;padding:10px;border-radius:6px;">
"Please be advised that this is an internal alert for testing purposes only. If you received this email, please disregard it."
      </pre>

      <hr>

      <p style="font-size:12px;color:#666;">
        Generated at: ${new Date().toLocaleString("id-ID")}<br>
        <small>${note}</small>
      </p>
    `;
}

module.exports = { renderDaily };