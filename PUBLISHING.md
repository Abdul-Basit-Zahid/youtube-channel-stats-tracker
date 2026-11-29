# Publishing Checklist: youtube-channel-stats-tracker

## 1. Actor Metadata
- **Name:** `youtube-channel-stats-tracker`
- **Title:** `YouTube Channel Uploads & Video Frequency Tracker`
- **Description:** `Extract YouTube channel video upload frequency, view metrics, publish dates, and video consistency without official Google API keys.`
- **Version:** `0.1.0`
- **Category:** Social Media / Influencer Analytics

## 2. Tested Performance
- Unit & Integration Tests: 4/4 passed via `node --test "test/*.test.js"`.
- Real RSS network integration test passed in 345ms.
- 0 proxy costs, 0 Google API quota requirements.

## 3. PPE Pricing Setup
- **Primary Event:** `video-record`
  - Title: `Video Record Extracted`
  - Price: `$0.002`
  - Description: `Charged for each video record extracted with publish dates, views, and upload frequency metrics.`
- **Start Event:** `apify-actor-start`
  - Title: `Actor Start`
  - Price: `$0.00005`
  - Description: `Charged once per run start.`
- **Minimum Run Limit:** `$0.01`
- Remove default `apify-default-dataset-item` result charge.
