/**
 * Unit & Integration Tests for YouTube Channel Stats Tracker
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseChannelIdentifier,
  parseRssXml,
  calculateFrequencyMetrics,
  scrapeChannelStats,
} from '../src/tracker.js';

test('parseChannelIdentifier should identify handles, IDs, and URLs', () => {
  assert.deepEqual(parseChannelIdentifier('UCBJycsmduvYEL83R_U4JriQ'), { type: 'id', value: 'UCBJycsmduvYEL83R_U4JriQ' });
  assert.deepEqual(parseChannelIdentifier('@mkbhd'), { type: 'handle', value: '@mkbhd' });
  assert.deepEqual(parseChannelIdentifier('https://www.youtube.com/@mkbhd'), { type: 'handle', value: '@mkbhd' });
  assert.deepEqual(parseChannelIdentifier('https://www.youtube.com/channel/UCBJycsmduvYEL83R_U4JriQ'), { type: 'id', value: 'UCBJycsmduvYEL83R_U4JriQ' });
  assert.equal(parseChannelIdentifier(''), null);
  assert.equal(parseChannelIdentifier(null), null);
});

test('parseRssXml should extract channel details and video entries', () => {
  const xml = `
    <?xml version="1.0" encoding="UTF-8"?>
    <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
      <yt:channelId>UCBJycsmduvYEL83R_U4JriQ</yt:channelId>
      <title>Marques Brownlee</title>
      <entry>
        <yt:videoId>ZvqYNSnsIDY</yt:videoId>
        <title>Welcome to MKBHQ! Studio Tour</title>
        <link rel="alternate" href="https://www.youtube.com/watch?v=ZvqYNSnsIDY"/>
        <published>2026-11-27T18:00:00+00:00</published>
        <updated>2026-11-28T09:00:00+00:00</updated>
        <media:group>
          <media:thumbnail url="https://i.ytimg.com/vi/ZvqYNSnsIDY/hqdefault.jpg"/>
          <media:description>Full tour of our video production studio.</media:description>
          <media:community>
            <media:statistics views="452100"/>
            <media:starRating count="32100" average="4.95"/>
          </media:community>
        </media:group>
      </entry>
    </feed>
  `;

  const { channel, videos } = parseRssXml(xml);
  assert.equal(channel.channelId, 'UCBJycsmduvYEL83R_U4JriQ');
  assert.equal(channel.title, 'Marques Brownlee');
  assert.equal(videos.length, 1);
  assert.equal(videos[0].videoId, 'ZvqYNSnsIDY');
  assert.equal(videos[0].title, 'Welcome to MKBHQ! Studio Tour');
  assert.equal(videos[0].views, 452100);
  assert.equal(videos[0].likesCount, 32100);
  assert.equal(videos[0].starRating, 4.95);
  assert.equal(videos[0].thumbnailUrl, 'https://i.ytimg.com/vi/ZvqYNSnsIDY/hqdefault.jpg');
});

test('calculateFrequencyMetrics should evaluate creator consistency correctly', () => {
  const videos = [
    { publishedAt: '2026-11-28T00:00:00Z' },
    { publishedAt: '2026-11-24T00:00:00Z' },
    { publishedAt: '2026-11-20T00:00:00Z' },
    { publishedAt: '2026-11-16T00:00:00Z' },
  ];

  const metrics = calculateFrequencyMetrics(videos);
  assert.equal(metrics.totalVideosAnalyzed, 4);
  assert.equal(metrics.averageDaysBetweenUploads, 4.0);
  assert.equal(metrics.uploadConsistency, '2-3 Times / Week');
  assert.ok(metrics.estimatedUploadsPerMonth > 7);
});

test('Integration: scrapeChannelStats should extract live YouTube channel videos', async () => {
  const result = await scrapeChannelStats('UCBJycsmduvYEL83R_U4JriQ');
  assert.equal(result.success, true);
  assert.equal(result.channel.title, 'Marques Brownlee');
  assert.ok(result.videos.length > 5);
  assert.ok(result.channel.frequency.totalVideosAnalyzed > 5);
  assert.ok(result.videos[0].views >= 0);
  assert.ok(result.videos[0].videoUrl.includes('youtube.com'));
});
