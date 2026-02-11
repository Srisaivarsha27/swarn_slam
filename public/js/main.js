const API_BASE = "http://localhost:5000/api";

async function loadSwarmInfo() {
  const infoDiv = document.getElementById("swarmInfo");
  if (!infoDiv) return;

  try {
    const res = await fetch(`${API_BASE}/swarm`);
    const data = await res.json();
    
    // ✅ Get actual member count from the array length
    const memberCount = data.members?.length || 0;
    
    infoDiv.innerHTML = `
      <h2>Swarm: ${data.name}</h2>
      <p>👑 Leader: ${data.leader.slice(0, 10)}...${data.leader.slice(-4)}</p>
      <p>👥 Members: ${memberCount}</p>
      <p>🔗 Status: ${memberCount > 0 ? 'Active' : 'Waiting for members'}</p>
    `;
  } catch (err) {
    infoDiv.innerHTML = `<p class="error">⚠️ Error loading swarm info</p>`;
    console.error("Error fetching swarm info:", err);
  }
}

// Join Form Handler
const joinForm = document.getElementById("joinForm");
if (joinForm) {
  joinForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const account = document.getElementById("swarmCode").value.trim();
    const displayName = document.getElementById("displayName").value.trim();
    const resDiv = document.getElementById("joinResult");

    if (!account || !displayName) {
      resDiv.innerHTML = `<p class="error">❌ Please fill in all fields</p>`;
      return;
    }

    resDiv.innerHTML = `<p>⏳ Joining swarm...</p>`;

    try {
      const res = await fetch(`${API_BASE}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account, displayName }),
      });
      const data = await res.json();
      
      if (res.ok) {
        resDiv.innerHTML = `<p class="success">✅ ${data.message}</p>`;
        joinForm.reset();
      } else {
        resDiv.innerHTML = `<p class="error">❌ ${data.error || 'Failed to join'}</p>`;
      }
    } catch (err) {
      resDiv.innerHTML = `<p class="error">❌ Network error. Is the server running?</p>`;
      console.error("Join error:", err);
    }
  });
}

// Load swarm info on page load
loadSwarmInfo();

// ✅ Auto-refresh every 5 seconds on index page
if (document.getElementById("swarmInfo")) {
  setInterval(loadSwarmInfo, 5000);
}