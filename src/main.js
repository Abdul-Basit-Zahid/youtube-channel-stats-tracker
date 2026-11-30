/**
 * YouTube Channel Uploads & Video Frequency Tracker
 * Apify Actor Main Entrypoint
 */
import { Actor } from 'apify';
import { parseChannelIdentifier, scrapeChannelStats } from './tracker.js';

await Actor.init();

// Switched off on 30 Nov 2026. Do not remove this without a data source that permits the use.
await Actor.fail("SWITCHED OFF: YouTube's terms restrict automated access without permission. No website is contacted and no results are charged.");

try {
  const input = (await Actor.getInput()) || {};
  const {
    channelUrls = ['https://www.youtube.com/@mkbhd'],
    maxVideos = 50,
  } = input;

  const rawList = Array.isArray(channelUrls) ? channelUrls : [channelUrls].filter(Boolean);
  const targetInputs = [];

  for (const item of rawList) {
    if (typeof item === 'string') {
      const splitItems = item.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
      targetInputs.push(...splitItems);
    } else if (item && typeof item === 'object' && item.url) {
      targetInputs.push(item.url.trim());
    }
  }

  const uniqueInputs = [...new Set(targetInputs)];

  if (uniqueInputs.length === 0) {
    console.log('No valid YouTube channel URLs or handles provided in input.');
    await Actor.exit();
  }

  console.log(`Starting tracking for ${uniqueInputs.length} YouTube channel(s)...`);

  let totalVideosTracked = 0;
  const failures = [];

  // Restart safety: a finished channel is not fetched or charged again.
  const kvStore = await Actor.openKeyValueStore();
  const stateKey = 'STATE_PROCESSED_CHANNELS';
  const done = new Set((await kvStore.getValue(stateKey)) || []);

  for (let i = 0; i < uniqueInputs.length; i++) {
    const rawInput = uniqueInputs[i];
    if (done.has(rawInput)) {
      console.log(`Already finished: ${rawInput}`);
      continue;
    }

    // The saved price is per channel, so check the spending limit before the channel.
    try {
      const left = Actor.getChargingManager().calculateMaxEventChargeCountWithinLimit('channel');
      if (left < 1) {
        console.warn('Reached maximum spending limit set by the user. Stopping.');
        break;
      }
    } catch {
      // Local, unpriced runs
    }

    console.log(`\n[${i + 1}/${uniqueInputs.length}] Analyzing channel: ${rawInput}...`);

    const result = await scrapeChannelStats(rawInput);

    if (result.success && result.channel && result.videos?.length > 0) {
      const channel = result.channel;
      const videos = (result.videos || []).slice(0, maxVideos);

      console.log(`✓ Channel: "${channel.title}" (${channel.channelId})`);
      console.log(`  Upload consistency: ${channel.frequency.uploadConsistency} (~${channel.frequency.averageDaysBetweenUploads} days between videos)`);
      console.log(`  Pushing ${videos.length} video record(s) to dataset...`);

      for (const video of videos) {
        totalVideosTracked++;

        await Actor.pushData({
          channelTitle: channel.title,
          channelId: channel.channelId,
          channelUrl: channel.channelUrl,
          channelFrequency: channel.frequency,
          videoId: video.videoId,
          videoTitle: video.title,
          videoUrl: video.videoUrl,
          publishedAt: video.publishedAt,
          updatedAt: video.updatedAt,
          views: video.views,
          likesCount: video.likesCount,
          starRating: video.starRating,
          thumbnailUrl: video.thumbnailUrl,
          description: video.description,
          scrapedAt: new Date().toISOString(),
        });
      }

      // One charge per channel, only after its real results were saved.
      try {
        await Actor.charge({ eventName: 'channel' });
      } catch {
        // Local, unpriced runs
      }
      done.add(rawInput);
      await kvStore.setValue(stateKey, Array.from(done));
    } else {
      failures.push(`${rawInput}: ${result.error || 'no videos in the public feed'}`);
      console.warn(`✗ ${failures[failures.length - 1]}`);
      await Actor.pushData({
        input: rawInput,
        success: false,
        error: result.error || 'Failed to fetch YouTube channel RSS feed.',
      });
    }

    // Gentle pacing
    if (i < uniqueInputs.length - 1) {
      await new Promise(r => setTimeout(r, 600));
    }
  }

  console.log('\n========================================');
  console.log(`Tracking Finished: ${totalVideosTracked} total video record(s) extracted.`);
  console.log('========================================\n');
} catch (err) {
  console.error('Fatal actor error:', err);
  await Actor.fail(`Actor execution failed: ${err.message}`);
} finally {
  await Actor.exit();
}
