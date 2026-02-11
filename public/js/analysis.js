// public/js/analysis.js
const API_BASE = "http://localhost:5000/api";

async function loadAnalysis() {
  const entriesList = document.getElementById("entriesList");
  const wordCloudContainer = document.getElementById("wordCloud");

  try {
    const res = await fetch(`${API_BASE}/entries`);
    const { entries } = await res.json();

    if (!entries || entries.length === 0) {
      entriesList.innerHTML = `<p>No entries yet — start submitting!</p>`;
      if (wordCloudContainer) wordCloudContainer.innerHTML = "";
      return;
    }

    // Sentiments & keywords
    const sentiments = entries.map(e => e.traits?.sentiment || "neutral");
    const words = entries.flatMap(e => e.traits?.keywords || []);

    // --- Sentiment Summary (highest sentiment) ---
    if (wordCloudContainer) {
      const counts = {};
      sentiments.forEach(s => counts[s] = (counts[s] || 0) + 1);
      
      // Find highest sentiment
      const highest = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      const [sentiment, count] = highest;
      const total = sentiments.length;
      const percentage = ((count / total) * 100).toFixed(0);
      
      // Color mapping
      const colorMap = {
        positive: "#4caf50",
        negative: "#f44336",
        neutral: "#2196f3"
      };
      
      const emoji = {
        positive: "😊",
        negative: "😔",
        neutral: "😐"
      };
      
      wordCloudContainer.innerHTML = `
        <div style="text-align: center; padding: 1rem;">
          <div style="font-size: 3rem; margin-bottom: 0.5rem;">${emoji[sentiment]}</div>
          <h3 style="margin: 0.5rem 0; color: ${colorMap[sentiment]}; font-size: 1.4rem;">
            ${sentiment.toUpperCase()}
          </h3>
          <p style="margin: 0.5rem 0; font-size: 1.1rem; color: #e0e0e0;">
            <strong>${count}</strong> out of ${total} entries (${percentage}%)
          </p>
          <div style="margin-top: 1rem; font-size: 0.85rem; color: #b0b0c0;">
            ${Object.entries(counts).map(([s, c]) => 
              `<span style="color: ${colorMap[s]}; margin: 0 0.5rem;">
                ${emoji[s]} ${s}: ${c}
              </span>`
            ).join('')}
          </div>
        </div>
      `;
    }

    // Sentiment Pie Chart - Compact with correct colors
    const counts = {};
    sentiments.forEach(s => counts[s] = (counts[s] || 0) + 1);

    // Map sentiments to colors: positive=green, negative=red, neutral=blue
    const colorMap = {
      positive: "#4caf50",
      negative: "#f44336",
      neutral: "#2196f3"
    };
    
    const labels = Object.keys(counts);
    const colors = labels.map(label => colorMap[label] || "#9e9e9e");

    new Chart(document.getElementById("sentimentChart"), {
      type: "pie",
      data: {
        labels: labels,
        datasets: [{
          data: Object.values(counts),
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: "#fff"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { 
          legend: { 
            position: "right",
            labels: {
              boxWidth: 12,
              padding: 8,
              font: { size: 11 }
            }
          }
        }
      }
    });

    // Entries list
    entriesList.innerHTML = entries.map(e => `
      <div class="entry-card">
        <h3>👤 ${e.member.slice(0, 10)}...</h3>
        <p>🧠 Traits: ${JSON.stringify(e.traits)}</p>
        <small>⏰ ${new Date(e.timestamp * 1000).toLocaleString()}</small>
      </div>
    `).join("");

  } catch (err) {
    console.error("Error loading analysis:", err);
    entriesList.innerHTML = `<p class="error">Failed to load entries.</p>`;
    if (wordCloudContainer) wordCloudContainer.innerHTML = "";
  }
}

window.addEventListener("DOMContentLoaded", loadAnalysis);