/**
 * YouTube Channel Uploads & Video Frequency Tracker
 * Apify Actor Main Entrypoint
 */
import { Actor } from 'apify';
import { parseChannelIdentifier, scrapeChannelStats } from './tracker.js';

await Actor.init();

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

  for (let i = 0; i < uniqueInputs.length; i++) {
    const rawInput = uniqueInputs[i];
    console.log(`\n[${i + 1}/${uniqueInputs.length}] Analyzing channel: ${rawInput}...`);

    const result = await scrapeChannelStats(rawInput);

    if (result.success && result.channel) {
      const channel = result.channel;
      const videos = (result.videos || []).slice(0, maxVideos);

      console.log(`✓ Channel: "${channel.title}" (${channel.channelId})`);
      console.log(`  Upload consistency: ${channel.frequency.uploadConsistency} (~${channel.frequency.averageDaysBetweenUploads} days between videos)`);
      console.log(`  Pushing ${videos.length} video record(s) to dataset...`);

      for (const video of videos) {
        // Budget guard: check if user has remaining limit for this event
        try {
          const chargingManager = Actor.getChargingManager();
          if (chargingManager && typeof chargingManager.calculateMaxEventChargeCountWithinLimit === 'function') {
            const canCharge = chargingManager.calculateMaxEventChargeCountWithinLimit('video-record');
            if (canCharge < 1) {
              console.warn('Reached maximum spending limit set by the user. Stopping further processing.');
              break;
            }
          }
        } catch {
          // Ignored in local mode
        }

        // Charge per successfully extracted video record ($0.002)
        try {
          await Actor.charge({ eventName: 'video-record' });
        } catch {
          // Ignored if unpriced
        }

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
    } else {
      console.warn(`✗ ${result.error || 'Failed to track channel'}`);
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
