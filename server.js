const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const Web3 = require("web3").default;
const fs = require("fs");
const path = require("path");
const Sentiment = require("sentiment"); // individual level emotion
const nlp = require("compromise"); // group level emotion
const crypto = require("crypto");

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static("public"));

// --- Safe JSON parser for traitsJson ---
function safeParseTraits(traitsJson) {
  if (!traitsJson) return {};
  try {
    let cleaned = traitsJson;
    if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
      cleaned = cleaned.slice(1, -1);
    }
    cleaned = cleaned.replace(/\\"/g, '"').replace(/\\'/g, "'");
    return JSON.parse(cleaned);
  } catch (err) {
    console.error("Failed to parse traitsJson:", traitsJson, err.message);
    return {};
  }
}

const web3 = new Web3("http://127.0.0.1:7545");

const buildPath = path.resolve(__dirname, "build/SwarmLearning.json");
if (!fs.existsSync(buildPath)) {
  console.error("❌ Contract not deployed yet. Run compile.js first!");
  process.exit(1);
}
const { abi, address } = JSON.parse(fs.readFileSync(buildPath, "utf8"));
const contract = new web3.eth.Contract(abi, address);
const sentiment = new Sentiment();

app.get("/", (req, res) => res.sendFile(__dirname + "/public/index.html"));

app.get("/api/test", async (req, res) => {
  try {
    const accounts = await web3.eth.getAccounts();
    res.json({ message: "Connected to blockchain!", accounts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/swarm", async (req, res) => {
  try {
    const swarmName = await contract.methods.swarmName().call();
    const leader = await contract.methods.leader().call();
    const members = await contract.methods.getAllMembers().call();
    res.json({ name: swarmName, leader, members });

  } catch (err) {
    res.status(500).json({ error: "Failed to fetch swarm details", details: err.message });
  }
});

app.post("/api/join", async (req, res) => {
  try {
    const { account, displayName } = req.body;
    
    // ✅ Validate inputs
    if (!account || !displayName) {
      return res.status(400).json({ error: "Missing account or displayName" });
    }
    
    // ✅ Check if valid Ethereum address
    if (!web3.utils.isAddress(account)) {
      return res.status(400).json({ error: "Invalid Ethereum address" });
    }

    // ✅ Check if already a member
    const member = await contract.methods.members(account).call();
    console.log(`Checking membership for ${account}:`, member);
    
    if (member.joined) {
      return res.status(400).json({ 
        error: "Already a member", 
        displayName: member.displayName 
      });
    }

    // ✅ Join the swarm
    console.log(`Joining swarm: ${displayName} (${account})`);
    await contract.methods.joinSwarm(displayName).send({ 
      from: account,
      gas: 500000 
    });
    
    res.json({ message: `Successfully joined as ${displayName}!` });
  } catch (err) {
    console.error("Join error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/submit", async (req, res) => {
  try {
    const { account, text } = req.body;
    if (!account || !text) return res.status(400).json({ error: "Missing account or text" });

    const sentimentResult = sentiment.analyze(text);
    const doc = nlp(text);
    const keywords = doc.nouns().out("array");

    const traitsJson = JSON.stringify({
      sentiment: sentimentResult.score > 0 ? "positive" : sentimentResult.score < 0 ? "negative" : "neutral",
      score: sentimentResult.score,
      keywords,
    });

    const textHash = crypto.createHash("sha256").update(text).digest("hex");

    const memberData = await contract.methods.members(account).call();
    if (!memberData.joined) {
      await contract.methods.joinSwarm("Anonymous").send({ from: account, gas: 500000 });
    }

    await contract.methods.submitEntry(textHash, traitsJson).send({
      from: account,
      gas: 2000000,
      gasPrice: '20000000000'
    });

    res.json({ message: "Entry submitted!", textHash, traits: traitsJson });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/entries", async (req, res) => {
  try {
    const count = await contract.methods.getEntryCount().call();
    console.log("Entry count from contract:", count);

    const entries = [];

    for (let i = 0; i < count; i++) {
      try {
        const entry = await contract.methods.getEntry(i).call();
        console.log(`Raw entry ${i}:`, entry);

        // ✅ Handle both array AND object returns from Web3
        const member = entry.member || entry[0];
        const textHash = entry.textHash || entry[1];
        const traitsJson = entry.traitsJson || entry[2];
        const timestamp = entry.timestamp || entry[3];

        const traits = safeParseTraits(traitsJson);
        entries.push({ member, textHash, traits, timestamp: Number(timestamp) });
      } catch (err) {
        console.error(`Failed to fetch entry ${i}:`, err.message);
        continue;
      }
    }

    console.log("✅ Returning entries:", entries);
    res.json({ entries });
  } catch (err) {
    console.error("Error fetching entries:", err);
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

app.get("/api/debug", async (req, res) => {
  try {
    const count = await contract.methods.getEntryCount().call();
    const memberCount = await contract.methods.getMemberCount().call();
    const allMembers = await contract.methods.getAllMembers().call();
    const firstEntry = count > 0 ? await contract.methods.getEntry(0).call() : null;
    
    res.json({ 
      entryCount: count, 
      memberCount,
      allMembers,
      firstEntry 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));