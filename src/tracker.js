/**
 * YouTube Channel Uploads & Video Frequency Tracker Engine
 * Parses YouTube public RSS feeds and calculates creator publishing consistency.
 */

/**
 * Extracts and classifies channel input (handle, ID, or URL).
 * @param {string} input - Channel URL, handle, or ID.
 * @returns {Object|null} - { type: 'id'|'handle'|'url', value: string }
 */
export function parseChannelIdentifier(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  // Raw 24-char Channel ID starting with UC
  if (/^UC[a-zA-Z0-9_-]{22}$/.test(trimmed)) {
    return { type: 'id', value: trimmed };
  }

  // Handle format like @mkbhd
  if (/^@[a-zA-Z0-9_.-]+$/.test(trimmed)) {
    return { type: 'handle', value: trimmed };
  }

  // URL matching
  const channelIdMatch = trimmed.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/i);
  if (channelIdMatch) {
    return { type: 'id', value: channelIdMatch[1] };
  }

  const handleMatch = trimmed.match(/\/(?:@|user\/|c\/)([a-zA-Z0-9_.-]+)/i);
  if (handleMatch) {
    return { type: 'handle', value: `@${handleMatch[1].replace(/^@/, '')}` };
  }

  return { type: 'url', value: trimmed };
}

/**
 * Resolves any YouTube handle or URL into the official 24-character Channel ID.
 * @param {Object} identifier - Parsed identifier { type, value }.
 * @returns {Promise<string|null>} - 24-char channel ID or null.
 */
export async function resolveChannelId(identifier) {
  if (!identifier) return null;
  if (identifier.type === 'id') return identifier.value;

  const url = identifier.type === 'handle'
    ? `https://www.youtube.com/${identifier.value}`
    : identifier.value;

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    if (!res.ok) return null;
    const html = await res.text();

    const patterns = [
      /<meta\s+itemprop=["']channelId["']\s+content=["'](UC[a-zA-Z0-9_-]{22})["']/i,
      /<link\s+rel=["']canonical["']\s+href=["']https:\/\/www\.youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})["']/i,
      /channel_id=(UC[a-zA-Z0-9_-]{22})/i,
      /\/channel\/(UC[a-zA-Z0-9_-]{22})/i,
    ];

    for (const pat of patterns) {
      const match = html.match(pat);
      if (match && match[1]) {
        return match[1];
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Decodes XML entities.
 */
function decodeXml(str) {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .trim();
}

/**
 * Parses YouTube Channel XML RSS feed into structured channel and video records.
 * @param {string} xml - Raw RSS XML.
 * @returns {Object} - Parsed channel metadata and videos array.
 */
export function parseRssXml(xml) {
  if (!xml || typeof xml !== 'string') return { channel: {}, videos: [] };

  // Channel metadata
  const channelTitleMatch = xml.match(/<feed[^>]*>[\s\S]*?<title>(.*?)<\/title>/i);
  const channelIdMatch = xml.match(/<yt:channelId>(.*?)<\/yt:channelId>/i);
  const authorNameMatch = xml.match(/<author>[\s\S]*?<name>(.*?)<\/name>/i);

  const channel = {
    channelId: channelIdMatch ? channelIdMatch[1].trim() : '',
    title: channelTitleMatch ? decodeXml(channelTitleMatch[1]) : (authorNameMatch ? decodeXml(authorNameMatch[1]) : 'YouTube Channel'),
    channelUrl: channelIdMatch ? `https://www.youtube.com/channel/${channelIdMatch[1].trim()}` : '',
  };

  const videos = [];
  const rawEntries = xml.split('<entry>');

  // The first slice is feed header; subsequent elements are entries
  for (let i = 1; i < rawEntries.length; i++) {
    const entry = rawEntries[i];

    const videoIdMatch = entry.match(/<yt:videoId>(.*?)<\/yt:videoId>/i);
    const titleMatch = entry.match(/<title>(.*?)<\/title>/i);
    const linkMatch = entry.match(/<link\s+rel=["']alternate["']\s+href=["'](.*?)["']/i);
    const publishedMatch = entry.match(/<published>(.*?)<\/published>/i);
    const updatedMatch = entry.match(/<updated>(.*?)<\/updated>/i);
    const viewsMatch = entry.match(/<media:statistics\s+views=["'](\d+)["']/i);
    const thumbMatch = entry.match(/<media:thumbnail\s+url=["'](.*?)["']/i);
    const ratingMatch = entry.match(/<media:starRating\s+count=["'](\d+)["'](?:\s+average=["']([\d.]+)["'])?/i);
    const descMatch = entry.match(/<media:description>([\s\S]*?)<\/media:description>/i);

    const videoId = videoIdMatch ? videoIdMatch[1].trim() : '';
    if (!videoId) continue;

    videos.push({
      videoId,
      title: titleMatch ? decodeXml(titleMatch[1]) : 'Untitled Video',
      videoUrl: linkMatch ? linkMatch[1].trim() : `https://www.youtube.com/watch?v=${videoId}`,
      publishedAt: publishedMatch ? publishedMatch[1].trim() : '',
      updatedAt: updatedMatch ? updatedMatch[1].trim() : '',
      views: viewsMatch ? parseInt(viewsMatch[1], 10) : 0,
      likesCount: ratingMatch ? parseInt(ratingMatch[1], 10) : 0,
      starRating: ratingMatch && ratingMatch[2] ? parseFloat(ratingMatch[2]) : null,
      thumbnailUrl: thumbMatch ? thumbMatch[1].trim() : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      description: descMatch ? decodeXml(descMatch[1]).slice(0, 500) : '',
    });
  }

  return { channel, videos };
}

/**
 * Computes frequency and consistency analytics from video publish dates.
 * @param {Array<Object>} videos - List of video objects.
 * @returns {Object} - Upload frequency metrics.
 */
export function calculateFrequencyMetrics(videos) {
  if (!Array.isArray(videos) || videos.length === 0) {
    return {
      totalVideosAnalyzed: 0,
      averageDaysBetweenUploads: null,
      estimatedUploadsPerMonth: 0,
      uploadConsistency: 'No Videos',
    };
  }

  // Filter valid publish dates and sort descending
  const sorted = [...videos]
    .map(v => new Date(v.publishedAt).getTime())
    .filter(t => !isNaN(t))
    .sort((a, b) => b - a);

  if (sorted.length < 2) {
    return {
      totalVideosAnalyzed: sorted.length,
      averageDaysBetweenUploads: null,
      estimatedUploadsPerMonth: 1,
      uploadConsistency: 'Single Upload',
    };
  }

  const gapsInDays = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const diffMs = sorted[i] - sorted[i + 1];
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    if (diffDays >= 0) gapsInDays.push(diffDays);
  }

  const avgDays = gapsInDays.reduce((sum, d) => sum + d, 0) / gapsInDays.length;
  const roundedAvgDays = Math.round(avgDays * 10) / 10;
  const monthlyUploads = roundedAvgDays > 0 ? Math.round((30.4 / roundedAvgDays) * 10) / 10 : 0;

  let consistency = 'Irregular';
  if (roundedAvgDays <= 1.5) consistency = 'Daily';
  else if (roundedAvgDays <= 4.0) consistency = '2-3 Times / Week';
  else if (roundedAvgDays <= 9.0) consistency = 'Weekly';
  else if (roundedAvgDays <= 18.0) consistency = 'Bi-Weekly';
  else if (roundedAvgDays <= 35.0) consistency = 'Monthly';

  return {
    totalVideosAnalyzed: sorted.length,
    newestUploadDate: new Date(sorted[0]).toISOString(),
    oldestUploadDate: new Date(sorted[sorted.length - 1]).toISOString(),
    averageDaysBetweenUploads: roundedAvgDays,
    estimatedUploadsPerMonth: monthlyUploads,
    uploadConsistency: consistency,
  };
}

/**
 * Scrapes YouTube channel stats and recent video uploads without official Google API.
 * @param {string} channelUrlOrHandle - YouTube handle, URL, or channel ID.
 * @returns {Promise<Object>} - Channel metrics and video records.
 */
export async function scrapeChannelStats(channelUrlOrHandle) {
  const identifier = parseChannelIdentifier(channelUrlOrHandle);
  if (!identifier) {
    return {
      success: false,
      error: 'Invalid YouTube channel identifier or URL.',
    };
  }

  const channelId = await resolveChannelId(identifier);
  if (!channelId) {
    return {
      success: false,
      error: `Could not resolve YouTube Channel ID for: ${channelUrlOrHandle}`,
    };
  }

  const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;

  let xml = '';
  try {
    const res = await fetch(rssUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      },
    });

    if (!res.ok) {
      return {
        success: false,
        channelId,
        error: `YouTube RSS feed returned HTTP ${res.status}: ${res.statusText}`,
      };
    }

    xml = await res.text();
  } catch (err) {
    return {
      success: false,
      channelId,
      error: `Failed to fetch YouTube RSS feed: ${err.message}`,
    };
  }

  const { channel, videos } = parseRssXml(xml);
  const frequency = calculateFrequencyMetrics(videos);

  return {
    success: true,
    channel: {
      ...channel,
      frequency,
    },
    videos,
  };
}
