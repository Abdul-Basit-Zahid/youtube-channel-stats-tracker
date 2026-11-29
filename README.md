# YouTube Channel Uploads & Video Frequency Tracker

[![Apify Store](https://img.shields.io/badge/Apify%20Store-Run%20Actor-FF9800?style=for-the-badge&logo=apify&logoColor=white)](https://apify.com/abzalp/youtube-channel-stats-tracker)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![Free Tier Supported](https://img.shields.io/badge/Free%20Tier-5%20USD%20Monthly-brightgreen?style=for-the-badge)](https://apify.com/abzalp/youtube-channel-stats-tracker)

> 🚀 **[Run this Actor on Apify Store](https://apify.com/abzalp/youtube-channel-stats-tracker)** — Instant cloud execution with zero setup, zero proxies needed, and free monthly credits.



Extract video upload frequency, titles, upload dates, views, likes, and publishing consistency for any YouTube channel without needing the paid official Google YouTube API.

Designed for influencer marketing agencies, brand sponsorships scouts, and talent managers evaluating creator consistency.

---

## Features

- **Upload Frequency Analytics:** Automatically computes creator upload velocity:
  - Average days between uploads (e.g. 3.5 days).
  - Estimated uploads per month (e.g. 8.7 videos/month).
  - Publishing consistency rating (`Daily`, `2-3 Times / Week`, `Weekly`, `Bi-Weekly`, `Monthly`, `Irregular`).
- **Video Metadata Extraction:** Pulls video titles, published timestamps, updated dates, view counts, ratings, and high-res thumbnails.
- **Smart Channel Resolution:** Accepts `@handles` (e.g. `@mkbhd`), channel URLs (`youtube.com/channel/UC...`), or raw 24-character Channel IDs.
- **$0 Proxy & $0 API Cost:** Operates via public XML RSS feeds, avoiding official Google API quota fees and proxy bans.

---

## Pricing (Pay-Per-Event)

- **$0.002** per video record extracted.
- **$0.00005** Actor start fee.
- **$0.00** charge for failed or non-existent channels.

---

## Input Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| `channelUrls` | Array | Yes | YouTube channel handles (`@mkbhd`), full URLs, or raw IDs (`UCBJycsmduvYEL83R_U4JriQ`). |
| `maxVideos` | Integer | No | Maximum videos to extract per channel (default: 50). |

---

## Output Dataset Schema

Each row pushed to the default dataset contains:

```json
{
  "channelTitle": "Marques Brownlee",
  "channelId": "UCBJycsmduvYEL83R_U4JriQ",
  "channelUrl": "https://www.youtube.com/channel/UCBJycsmduvYEL83R_U4JriQ",
  "channelFrequency": {
    "totalVideosAnalyzed": 15,
    "averageDaysBetweenUploads": 3.2,
    "estimatedUploadsPerMonth": 9.5,
    "uploadConsistency": "2-3 Times / Week",
    "newestUploadDate": "2026-11-27T18:06:02.000Z",
    "oldestUploadDate": "2026-10-12T15:20:00.000Z"
  },
  "videoId": "ZvqYNSnsIDY",
  "videoTitle": "Welcome to MKBHQ! Studio Tour",
  "videoUrl": "https://www.youtube.com/watch?v=ZvqYNSnsIDY",
  "publishedAt": "2026-11-27T18:06:02+00:00",
  "updatedAt": "2026-11-28T09:42:10+00:00",
  "views": 452100,
  "likesCount": 32100,
  "starRating": 4.95,
  "thumbnailUrl": "https://i.ytimg.com/vi/ZvqYNSnsIDY/hqdefault.jpg",
  "description": "Full tour of our video production studio.",
  "scrapedAt": "2026-11-28T10:20:00.000Z"
}
```


---

## 🔗 Related Developer Tools & Ecosystem

Extend your automation workflows with our companion tools on the Apify Store:

* 📄 **[YouTube Transcript & Subtitle Extractor](https://apify.com/abzalp/youtube-transcript-extractor)** — Extract clean video transcripts in Markdown & JSON for AI and LLMs.
* 🎥 **[Video Compressor & Audio Extractor](https://apify.com/abzalp/video-compressor-converter)** — Fast video compression, format conversion, and clean MP3 audio extraction.
* 📊 **[Google Sheets Sync & Importer](https://apify.com/abzalp/google-sheets-sync)** — Automatically export and append Apify dataset rows directly to Google Sheets.
* 📑 **[Dataset to Excel Report Generator](https://apify.com/abzalp/dataset-to-excel-report)** — Convert raw scraping datasets into styled, formatted Excel (.xlsx) reports with auto-filters.
* 📸 **[Website Screenshot & PDF Capture API](https://apify.com/abzalp/website-screenshot)** — Capture full-page screenshots and PDFs with mobile/retina presets and ad-blocking.
* 🖼️ **[AI Image Upscaler & Enhancer](https://apify.com/abzalp/ai-image-upscaler)** — Upscale low-resolution photos and images to 4K Ultra HD.
