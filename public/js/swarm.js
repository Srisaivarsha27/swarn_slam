// public/js/swarm.js
const API_BASE = "http://localhost:5000/api";

/**
 * Load and display swarm information (name, leader, members)
 */
async function loadSwarmInfo() {
  const infoDiv = document.getElementById("swarmInfo");
  if (!infoDiv) return; // skip if element not on page

  try {
    const res = await fetch(`${API_BASE}/swarm`);
    const data = await res.json();

    infoDiv.innerHTML = `
      <h2>Swarm: ${data.name}</h2>
      <p>Leader: ${data.leader}</p>
      <p>Members: ${data.members.length}</p>
      <ul>
        ${data.members.map(m => `<li>${m.slice(0, 10)}...</li>`).join("")}
      </ul>
    `;
  } catch (err) {
    infoDiv.innerHTML = `<p class="error">Error loading swarm info</p>`;
    console.error("Error fetching swarm info:", err);
  }
}
