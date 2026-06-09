// script.js

// ========== 🟢 REGISTER PAGE SCRIPT ==========
async function handleRegistration(e) {
  e.preventDefault();

  // Grab values and trim spaces
  const name = document.getElementById("name")?.value.trim();
  const email = document.getElementById("email")?.value.trim();
  const phone = document.getElementById("phone")?.value.trim();
  const eventSelect = document.getElementById("event");
  const eventName = eventSelect ? eventSelect.value : "";

  // Validation: ensure all fields are filled
  if (!name || !email || !phone || !eventName) {
    alert("⚠️ Please fill in all fields!");
    return;
  }

  try {
    const response = await fetch("http://localhost:3000/send-qrcode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, eventName }),
    });

    const result = await response.json();

    if (result.success && result.qrCodeBase64) {
      // Save for success page
      localStorage.setItem("lastName", name);
      localStorage.setItem("lastEvent", eventName);
      localStorage.setItem("lastQR", result.qrCodeBase64);

      // Redirect to success page
      window.location.href = "success.html";
    } else {
      alert("⚠️ " + (result.message || "Registration failed."));
    }
  } catch (error) {
    console.error("Registration Error:", error);
    alert("❌ Unable to connect to the server. Please try again later.");
  }
}

// ========== 🟢 SUCCESS PAGE SCRIPT ==========
function loadSuccessPage() {
  const qrCodeContainer = document.getElementById("qrcode");
  if (!qrCodeContainer) return; // only run on success.html

  const name = localStorage.getItem("lastName");
  const eventName = localStorage.getItem("lastEvent");
  const qrCodeBase64 = localStorage.getItem("lastQR");

  if (name && eventName && qrCodeBase64) {
    qrCodeContainer.innerHTML = `
      <h2>🎉 Registration Successful!</h2>
      <p>Thank you <b>${name}</b> for registering for <b>${eventName}</b>.</p>
      <p>📧 Check your email for the event details and QR code.</p>
      <img src="${qrCodeBase64}" alt="QR Code" />
    `;
  } else {
    qrCodeContainer.innerHTML = `
      <p>⚠️ No registration data found. Please register again.</p>
      <a href="index.html"><button>⬅ Back to Home</button></a>
    `;
  }
}

// ========== 🟢 PAGE INITIALIZATION ==========
document.addEventListener("DOMContentLoaded", () => {
  // Register page — attach form handler
  const regForm = document.getElementById("regForm");
  if (regForm) regForm.addEventListener("submit", handleRegistration);

  // Success page — load QR info
  loadSuccessPage();
});
