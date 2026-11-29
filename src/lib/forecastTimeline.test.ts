import assert from 'node:assert/strict';
import test from 'node:test';
import type { ViewpointRecord } from '../types/research.ts';
import { addCalendarMonths, buildForecastTimeline, forecastTarget, forecastWindowKey } from './forecastTimeline.ts';

function prediction(quote: string, date: string, overrides: Partial<ViewpointRecord> = {}): ViewpointRecord {
  return {
    id: quote, leaderId: 'person', rawContentId: 'source', summary: quote, evidenceQuote: quote,
    evidenceTranslation: null, videoTimestampSec: null, screenshotUrl: null, sourceCitation: null,
    viewpointType: 'prediction', domainTag: 'AI与世界模型', timeHorizon: '3y', targetYear: 2029,
    reasoningPremise: null, verificationStatus: 'pending', verificationNote: null, verificationEvidenceUrl: null,
    verifiedAt: null, createdAt: date, publishedAt: date, sourceDateVerified: true,
    sourcePublishedDate: date, dateDetails: { kind: 'spoken' },
    leader: { id: 'person', name: 'Person', nameCn: null, title: '', company: '', avatarInitials: '', avatarTone: '', avatarUrl: null, xHandle: null },
    source: { id: 'source', platform: 'interview', sourceUrl: 'https://example.com/original', title: null, rawText: quote },
    ...overrides,
  };
}

test('calendar month offsets preserve the day where possible and clamp at month end', () => {
  assert.equal(addCalendarMonths('2026-11-29', 3), '2027-02-28');
  assert.equal(addCalendarMonths('2024-01-31', 1), '2024-02-29');
  assert.equal(addCalendarMonths('2024-02-29', 12), '2025-02-28');
  assert.equal(addCalendarMonths('2026-11-29', -120), '2016-11-29');
});

test('relative deadlines use the spoken date and preserve explicit ranges', () => {
  const relative = prediction('We expect a launch in 3 to 6 months.', '2026-10-31', {
    dateDetails: { kind: 'spoken', republishedOn: '2026-11-02' },
  });
  assert.equal(forecastTarget(relative)?.label, '2027-01-31 至 2027-04-30');
  assert.equal(forecastTarget({ ...relative, dateDetails: { kind: 'republished' } }), null);
  assert.equal(forecastTarget(prediction('未来1个月至3个月会出现拐点', '2026-11-29'))?.label, '2026-12-29 至 2027-02-28');
  assert.equal(forecastTarget(prediction('未来3个月到1年会出现拐点', '2026-11-29')), null);
  assert.equal(forecastTarget(prediction('The change is coming eventually.', '2026-10-31')), null);
});

test('windows partition upcoming target dates and preserve recurring calendar labels', () => {
  const rows = [
    prediction('Launch in 2026-11-29.', '2026-10-20'),
    prediction('Launch in 2026-12-29.', '2026-10-20'),
    prediction('Launch in 2026-12-30.', '2026-10-20'),
    prediction('We expect a result in 2026.', '2025-07-23'),
    prediction('Launch in 2027-11-29.', '2026-10-20'),
    prediction('Launch in 2027-11-30.', '2026-10-20'),
    prediction('Launch in 2025-06.', '2025-01-29'),
    prediction('Launch in 2042.', '2026-10-20'),
    prediction('Launch in 2027-02-30.', '2026-10-20'),
    prediction('Launch in 2027.', '2016-11-28'),
    prediction('Another launch in 2027.', '2016-11-29'),
    prediction('Launch sometime.', '2026-11-30'),
    prediction('Launch by 2027.', '2026-10-20', { sourceDateVerified: false }),
  ];
  const timeline = buildForecastTimeline(rows);
  assert.equal(timeline.reviewedViewpoints, 10);
  assert.deepEqual(timeline.windows.map(window => window.entries.length), [2, 2, 0, 0, 1, 2, 0, 0]);
  assert.equal(timeline.windows[1].entries[1].target?.label, '2026 年');
  assert.equal(timeline.expired.length, 1);
  assert.equal(timeline.beyond.length, 1);
  assert.equal(timeline.undated.length, 1);
  assert.equal(timeline.unverified.length, 1);
  assert.equal(forecastWindowKey('1y'), forecastWindowKey('12m'));
});

test('results require a public source and must be known by the snapshot date', () => {
  const row = prediction('Launch in 2026-11-29.', '2026-10-20', {
    verificationStatus: 'fulfilled', verificationNote: 'Released.',
    verificationEvidenceUrl: 'https://example.com/launch',
    verifiedAt: '2026-11-29T16:00:00Z',
  });
  assert.equal(buildForecastTimeline([row]).windows[0].entries[0].progress, undefined);
  row.verifiedAt = '2026-11-29T15:59:00Z';
  assert.equal(buildForecastTimeline([row]).windows[0].entries[0].progress?.label, '已兑现');
  row.verificationEvidenceUrl = 'http://localhost/launch';
  assert.equal(buildForecastTimeline([row]).windows[0].entries[0].progress, undefined);
});
