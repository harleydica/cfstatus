const nodemailer = require("nodemailer");
const { smtp } = require("../config/config");

const transporter = nodemailer.createTransport({
  host: smtp.host,
  port: smtp.port,
  secure: smtp.secure,
  auth: {
    user: smtp.user,
    pass: smtp.pass,
  },
});

transporter.verify((err) => {
  if (err) {
    console.error("❌ SMTP VERIFY FAILED:", err.message);
  } else {
    console.log("✅ SMTP READY");
  }
});

async function sendEmail(subject, html) {
  return transporter.sendMail({
    from: smtp.from,
    to: smtp.to,
    subject,
    html,
  });
}

module.exports = { sendEmail };
