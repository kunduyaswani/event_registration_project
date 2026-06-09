// server.js
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const QRCode = require("qrcode");
const nodemailer = require("nodemailer");
const { v4: uuidv4 } = require("uuid");

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, "registrations.json");

app.use(cors());
app.use(bodyParser.json());

// Read / Write helpers
function readRegistrations() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeRegistrations(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// =========================
// ✅ Registration + QR + Email
// =========================
app.post("/send-qrcode", async (req, res) => {
  const { name, email, phone, eventName } = req.body;

  if (!name || !email || !phone || !eventName)
    return res.json({ success: false, message: "All fields required." });

  let registrations = readRegistrations();
  const exists = registrations.find(r => r.email === email && r.eventName === eventName);
  if (exists)
    return res.json({ success: false, message: "You already registered for this event." });

  const regObj = {
    id: uuidv4(),
    name,
    email,
    phone,
    eventName,
    checkedIn: false,
    date: new Date().toISOString()
  };

  const qrData = `${name} | ${email} | ${eventName}`;
  const qrCodeBase64 = await QRCode.toDataURL(qrData);
  regObj.qrCodeBase64 = qrCodeBase64;

  registrations.push(regObj);
  writeRegistrations(registrations);

  // ✅ Convert Base64 to Buffer for inline attachment
  const qrBuffer = Buffer.from(qrCodeBase64.split(",")[1], "base64");

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: "srideviresula@gmail.com", // 🟢 replace with your Gmail
      pass: "bqev vnog oyxo cnnb"      // 🟢 replace with Gmail App Password
    }
  });

  const mailOptions = {
    from: "srideviresula@gmail.com",
    to: email,
    subject: `Registration Confirmed: ${eventName}`,
    html: `
      <h3>Hello ${name},</h3>
      <p>Thank you for registering for <b>${eventName}</b>.</p>
      <p>Scan this QR code at event check-in:</p>
      <img src="cid:qrcode1" style="width:180px;height:180px;" />
      <br><p>Best regards,<br>Event Team</p>
    `,
    attachments: [
      {
        filename: "qrcode.png",
        content: qrBuffer,
        cid: "qrcode1" // same as in <img src="cid:qrcode1">
      }
    ]
  };

  try {
    await transporter.sendMail(mailOptions);
    res.json({ success: true, qrCodeBase64, regObj, message: "Registered successfully!" });
  } catch (err) {
    console.error("Email Error:", err);
    res.json({
      success: true,
      qrCodeBase64,
      regObj,
      message: "Registered successfully, but email could not be sent."
    });
  }
});

// =========================
// ✅ Admin APIs
// =========================
app.get("/registrations", (req, res) => res.json(readRegistrations()));

app.put("/registrations/:id/checkin", (req, res) => {
  const { id } = req.params;
  const { checkedIn } = req.body;
  let registrations = readRegistrations();
  const reg = registrations.find(r => r.id === id);
  if (reg) reg.checkedIn = !!checkedIn;
  writeRegistrations(registrations);
  res.json({ success: true });
});

app.delete("/registrations/:id", (req, res) => {
  const { id } = req.params;
  let registrations = readRegistrations().filter(r => r.id !== id);
  writeRegistrations(registrations);
  res.json({ success: true });
});

// =========================
// ✅ Start Server
// =========================
app.listen(PORT, () => console.log(`✅ Server running at http://localhost:${PORT}`));
