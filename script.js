// API Configuration
// For local development: leave as localhost:3000
// For production: update this to your Render/Railway backend URL (e.g., https://your-backend.onrender.com)
const API_BASE_URL =
  window.location.hostname === 'localhost'
    ? 'http://localhost:3000'
    : 'https://your-backend-url.onrender.com'; // Update this after deploying backend

const config = {
  teams: [
    'field',
    'AM',
    'inside',
    'midmarket',
    'PTM',
    'reseller',
    'HRC',
    'Benefits',
    'Recruiting',
  ],
  campaignTypes: [
    'Event',
    'webinar',
    '3P',
    'email',
    'mailer',
    'HQL',
    'CS',
    'CPC',
    'Association',
  ],
  channels: [
    'SELECTHUB',
    'Software-Advice',
    'TP',
    'MVF',
    'Reachmail',
    'Linkedin',
    'Meta',
    'Conference',
    'Hubspot',
    'google',
    'membership',
    'asure hosted',
  ],
  years: Array.from({ length: 15 }, (_, i) => (2026 + i).toString()),
  tiers: ['1', '2', '3'],
};

function $(id) {
  return document.getElementById(id);
}

function setOptions(select, values) {
  select.innerHTML = values
    .map((value) => `<option value="${value}">${value}</option>`)
    .join('\n');
}

function normalize(value) {
  return value.trim().replace(/\s+/g, ' ');
}

function slugifyCampaignName(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '_');
}

function buildSfid({ team, campaignType, channel, campaignName, year, tier }) {
  const slugName = slugifyCampaignName(campaignName);
  return `${team}_${campaignType}_${channel}_${slugName}_${year}_${tier}`;
}

function showAlert(message, type = 'success') {
  const alertEl = $('alert');
  alertEl.textContent = message;
  alertEl.className = 'alert';
  alertEl.classList.add(type); // success or error
  alertEl.classList.remove('hidden');
}

function hideAlert() {
  $('alert').classList.add('hidden');
}

function showResult(sfid) {
  $('result').classList.remove('hidden');
  $('sfidOutput').textContent = sfid;
}

function hideResult() {
  $('result').classList.add('hidden');
  $('sfidOutput').textContent = '';
}

function refreshHistory() {
  fetch(`${API_BASE_URL}/api/history`)
    .then((res) => res.json())
    .then((data) => {
      const tbody = document.querySelector('#historyTable tbody');
      tbody.innerHTML = data.ids
        .slice()
        .reverse()
        .map(
          (entry) =>
            `<tr><td>${entry.sfid}</td><td>${new Date(entry.createdAt).toLocaleString()}</td></tr>`
        )
        .join('');
    })
    .catch((err) => {
      console.error('History load failed', err);
    });
}

function initForm() {
  setOptions($('team'), config.teams);
  setOptions($('campaignType'), config.campaignTypes);
  setOptions($('channel'), config.channels);
  setOptions($('year'), config.years);
  setOptions($('tier'), config.tiers);

  // Tab switching
  $('campaignsTab').addEventListener('click', () => switchTab('campaigns'));
  $('historyTab').addEventListener('click', () => switchTab('history'));
  $('utmTab').addEventListener('click', () => switchTab('utm'));
  $('settingsTab').addEventListener('click', () => switchTab('settings'));

  // SFID form
  $('sfid-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    hideAlert();

    const payload = {
      team: normalize($('team').value),
      campaignType: normalize($('campaignType').value),
      channel: normalize($('channel').value),
      campaignName: normalize($('campaignName').value),
      year: normalize($('year').value),
      tier: normalize($('tier').value),
    };

    if (!payload.campaignName) {
      showAlert('Campaign Name is required.', 'error');
      return;
    }

    const sfid = buildSfid(payload);

    try {
      const response = await fetch(`${API_BASE_URL}/api/check-sfid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, sfid }),
      });

      if (response.status === 409) {
        const body = await response.json();
        showAlert(body.message || 'SFID already exists.', 'error');
        hideResult();
        return;
      }

      if (!response.ok) {
        const body = await response.json();
        showAlert(body.message || 'Error generating SFID', 'error');
        hideResult();
        return;
      }

      const body = await response.json();
      showResult(body.sfid);
      showAlert('SFID generated successfully.', 'success');
      refreshHistory();
    } catch (error) {
      console.error('Network error', error);
      showAlert(
        'Unable to reach the server. Ensure server is running.',
        'error'
      );
      hideResult();
    }
  });

  $('copyBtn').addEventListener('click', async () => {
    const sfid = $('sfidOutput').textContent;
    if (!sfid) return;
    await navigator.clipboard.writeText(sfid);
    showAlert('SFID copied to clipboard.', 'success');
  });

  $('exportBtn').addEventListener('click', () => {
    fetch(`${API_BASE_URL}/api/history`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.ids || data.ids.length === 0) {
          showAlert('No IDs to export.', 'error');
          return;
        }
        // Build CSV header
        const headers = [
          'SFID',
          'Team',
          'Campaign Type',
          'Channel',
          'Campaign Name',
          'Year',
          'Tier',
          'Created',
        ];
        const rows = data.ids.map((entry) => [
          entry.sfid,
          entry.team,
          entry.campaignType,
          entry.channel,
          entry.campaignName,
          entry.year,
          entry.tier,
          new Date(entry.createdAt).toLocaleString(),
        ]);
        const csv = [
          headers.join(','),
          ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
        ].join('\n');

        // Download CSV
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sfid-export-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        showAlert('History exported to CSV.', 'success');
      })
      .catch((err) => {
        console.error('Export failed', err);
        showAlert('Failed to export history.', 'error');
      });
  });

  // UTM form
  $('utm-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    hideUtmAlert();

    const campaign = normalize($('utmCampaign').value);
    const source = normalize($('utmSource').value);
    const medium = normalize($('utmMedium').value);
    const term = normalize($('utmTerm').value);
    const content = normalize($('utmContent').value);
    const baseUrl = $('baseUrl').value;

    if (!campaign || !source || !medium || !baseUrl) {
      showUtmAlert('Required fields are missing.', 'error');
      return;
    }

    const uniqueId =
      Date.now().toString(36) + Math.random().toString(36).substr(2);
    const utmUrl = buildUtmUrl(
      baseUrl,
      source,
      medium,
      campaign,
      term,
      content,
      uniqueId
    );

    showUtmResult(utmUrl);
    showUtmAlert('UTM URL generated successfully.', 'success');
  });

  $('copyUtmBtn').addEventListener('click', async () => {
    const utmUrl = $('utmOutput').textContent;
    if (!utmUrl) return;
    await navigator.clipboard.writeText(utmUrl);
    showUtmAlert('UTM URL copied to clipboard.', 'success');
  });

  // Settings form
  $('settings-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const defaultSource = $('defaultSource').value;
    const defaultMedium = $('defaultMedium').value;
    localStorage.setItem('defaultUtmSource', defaultSource);
    localStorage.setItem('defaultUtmMedium', defaultMedium);
    showUtmAlert('Settings saved.', 'success');
  });

  // Load settings
  $('defaultSource').value = localStorage.getItem('defaultUtmSource') || '';
  $('defaultMedium').value = localStorage.getItem('defaultUtmMedium') || '';

  // History will be loaded when the history tab is activated
}

function switchTab(tab) {
  // Hide all tabs
  document
    .querySelectorAll('.tab')
    .forEach((t) => t.classList.remove('active'));
  document
    .querySelectorAll('.tab-content')
    .forEach((c) => c.classList.remove('active'));

  // Show selected tab
  $(`${tab}Tab`).classList.add('active');
  $(`${tab}Section`).classList.add('active');

  // Refresh history when history tab is activated
  if (tab === 'history') {
    refreshHistory();
  }
}

function buildUtmUrl(
  baseUrl,
  source,
  medium,
  campaign,
  term,
  content,
  uniqueId
) {
  const params = new URLSearchParams();
  params.append('utm_source', source);
  params.append('utm_medium', medium);
  params.append('utm_campaign', campaign + '_' + uniqueId);
  if (term) params.append('utm_term', term);
  if (content) params.append('utm_content', content);
  return `${baseUrl}?${params.toString()}`;
}

function showUtmAlert(message, type = 'success') {
  const alertEl = $('utmAlert');
  alertEl.textContent = message;
  alertEl.className = 'alert';
  alertEl.classList.add(type);
  alertEl.classList.remove('hidden');
}

function hideUtmAlert() {
  $('utmAlert').classList.add('hidden');
}

function showUtmResult(utmUrl) {
  $('utmResult').classList.remove('hidden');
  $('utmOutput').textContent = utmUrl;
}

function hideUtmResult() {
  $('utmResult').classList.add('hidden');
  $('utmOutput').textContent = '';
}

window.addEventListener('DOMContentLoaded', () => {
  initForm();
});
