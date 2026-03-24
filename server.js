const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname)));

const dataFile = path.join(__dirname, 'data', 'sfid-store.json');

function ensureDataFile() {
  const dir = path.dirname(dataFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify({ ids: [] }, null, 2));
  }
}

function readStore() {
  ensureDataFile();
  const raw = fs.readFileSync(dataFile, 'utf-8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    console.error('Invalid JSON in data file', err);
    return { ids: [] };
  }
}

function writeStore(store) {
  fs.writeFileSync(dataFile, JSON.stringify(store, null, 2));
}

function validatePayload(body) {
  const { team, campaignType, channel, campaignName, year, tier, sfid } = body;
  if (
    !team ||
    !campaignType ||
    !channel ||
    !campaignName ||
    !year ||
    !tier ||
    !sfid
  ) {
    return 'All fields are required.';
  }
  return null;
}

app.post('/api/check-sfid', (req, res) => {
  const payload = req.body;
  const error = validatePayload(payload);
  if (error) {
    return res.status(400).json({ message: error });
  }

  const store = readStore();
  const exists = store.ids.some((item) => item.sfid === payload.sfid);

  if (exists) {
    return res
      .status(409)
      .json({ exists: true, message: 'SFID already exists.' });
  }

  const entry = {
    sfid: payload.sfid,
    team: payload.team,
    campaignType: payload.campaignType,
    channel: payload.channel,
    campaignName: payload.campaignName,
    year: payload.year,
    tier: payload.tier,
    createdAt: new Date().toISOString(),
  };

  store.ids.push(entry);
  writeStore(store);

  return res.json({
    exists: false,
    sfid: payload.sfid,
    message: 'SFID created.',
  });
});

app.get('/api/history', (req, res) => {
  const store = readStore();
  res.json({ ids: store.ids });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`SFID generator server running at http://localhost:${PORT}`);
});
