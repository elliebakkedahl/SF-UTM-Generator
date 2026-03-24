# SFID Generator Web App

This app generates standardized Salesforce campaign IDs and UTM parameters with duplicate prevention.

## Features

- Form-based ID generation using field values
- Duplicate detection with clear error message
- API-backed persistence for cross-user enforcement
- History view of generated IDs
- Copy to clipboard for easy Salesforce paste
- CSV export for all generated IDs
- Campaign name slug normalization (lowercase, underscores)
- UTM parameter generation for marketing campaigns
- Unique UTM codes with timestamps/UUIDs
- Configurable default UTM settings

## Fields

### SFID Generator

- Team
- Campaign Type (includes `mailer`)
- Channel
- Campaign Name (text, auto-normalized)
- Year (2026-2040)
- Tier (1/2/3)

### UTM Generator

- Campaign/Event ID (can use generated SFID)
- UTM Source (required)
- UTM Medium (required)
- UTM Term (optional)
- UTM Content (optional)
- Base URL (required)

## Format

### SFID

`<Team>_<CampaignType>_<Channel>_<CampaignName>_<Year>_<Tier`

Example: `Midmarket_email_Hubspot_peo_attack_2026_2`

### UTM URL

`https://example.com?utm_source=linkedin&utm_medium=social&utm_campaign=CampaignName_uniqueId&utm_term=keyword&utm_content=variant`

## Setup

1. Install dependencies
   ```bash
   npm install
   ```
2. Start server
   ```bash
   npm start
   ```
3. Open browser on `http://localhost:3000/index.html`

## Scripts

- `npm start` - Start the server on port 3000
- `npm run format` - Format code with prettier

## API

- `POST /api/check-sfid` - create and dedupe SFID
- `GET /api/history` - get all generated SFIDs

## Persistence

- File store: `data/sfid-store.json`
