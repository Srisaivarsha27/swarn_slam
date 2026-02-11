const API_BASE = "http://localhost:5000/api";
const form = document.getElementById("submitForm");
const status = document.getElementById("status");
const debug = document.getElementById("debug");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  status.textContent = "⏳ Submitting entry...";
  debug.textContent = "";

  const account = document.getElementById("account").value.trim();
  const text = document.getElementById("entryText").value.trim();

  if (!account || !text) {
    status.textContent = "❌ Please provide both account and text.";
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ account, text }),
    });
    const data = await res.json();
    debug.textContent = JSON.stringify({ status: res.status, body: data }, null, 2);

    if (res.ok) status.textContent = "✅ Entry submitted successfully!";
    else status.textContent = `❌ Error submitting entry: ${data.error || "unknown"}`;
  } catch (err) {
    status.textContent = "❌ Network or server error (see console).";
    debug.textContent = String(err);
  }
});
