import { createHash } from 'node:crypto';
import { asc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, sourceIngestionLock } from './index.ts';
import { atomicViewpoints, leaders, rawContents } from './schema.ts';
import { ensureDatabaseSeeded } from './seed.ts';
import { DOMAIN_TAGS, PLATFORMS, TIME_HORIZONS, VIEWPOINT_TYPES } from '../lib/constants.ts';
import { DateDetailsSchema } from '../lib/viewpointDateSchema.ts';
import { dateDetailsError, type DateDetails } from '../lib/viewpointDates.ts';
import { publicationDate } from '../lib/publicationWindow.ts';
import { manualPublicSourceUrl, publicEvidenceUrl, sourceKey } from '../lib/sourceEvidence.ts';

const MAX_ROWS = 200;
export const CandidateBatchSchema = z.object({ rows: z.array(z.unknown()).min(1).max(MAX_ROWS) });
const CandidateSchema = z.object({
  status: z.string().optional().refine(value => value !== 'needs_review' && value !== 'needs-review'),
  leaderName: z.string().trim().min(1).max(100),
  publishedAt: z.iso.date(),
  dateDetails: DateDetailsSchema.optional(),
  platform: z.enum(PLATFORMS).exclude(['manual']),
  sourceTitle: z.string().trim().min(1).max(300),
  sourceUrl: z.string().trim().max(600).refine(value => publicEvidenceUrl(value) !== null),
  summary: z.string().trim().min(4).max(120),
  evidenceQuote: z.string().trim().min(4).max(2000),
  evidenceTranslation: z.string().trim().max(2000).nullish(),
  videoTimestampSec: z.number().int().min(0).max(86400).nullish(),
  domainTag: z.enum(DOMAIN_TAGS),
  viewpointType: z.enum(VIEWPOINT_TYPES).default('judgment'),
  timeHorizon: z.enum(TIME_HORIZONS).default('none'),
  targetYear: z.number().int().min(2020).max(2060).nullish(),
  rawText: z.string().trim().max(12000).nullish(),
  sourceCitation: z.string().trim().max(300).nullish(),
});

const ManualSourceCandidateSchema = CandidateSchema.extend({
  publishedAt: z.union([z.iso.date(), z.literal('')]),
  sourceUrl: z.string().trim().max(600).refine(value => !value || manualPublicSourceUrl(value) !== null),
  platform: z.enum(PLATFORMS),
  sourceDateVerified: z.boolean(),
  originalText: z.string().max(40000).optional(),
}).refine(row => !row.sourceDateVerified || Boolean(row.publishedAt && row.sourceUrl), { path: ['sourceDateVerified'] });

const fieldLabels: Record<string, string> = {
  originalText: '识别所用原文', sourceDateVerified: '出处核对状态', status: '人工审核状态', leaderName: '说话人', publishedAt: '观点日期（YYYY-MM-DD）', dateDetails: '日期类型和刊载日期', platform: '平台',
  sourceTitle: '来源标题', sourceUrl: '公开来源链接', summary: '摘要',
  evidenceQuote: '原文节选', domainTag: '行业标签', viewpointType: '观点类型',
  timeHorizon: '预测期限', targetYear: '目标年', rawText: '原文上下文',
  evidenceTranslation: '译文', videoTimestampSec: '视频时间戳', sourceCitation: '引文定位',
};

const normalizeText = (value: string) => value.normalize('NFKC').trim().replace(/\s+/g, ' ');

function linkedPublication(primary: string, details?: DateDetails | null) {
  if (details?.republishedOn) return { kind: 'republished', date: details.republishedOn };
  if (details?.kind && details.kind !== 'spoken') return { kind: details.kind, date: primary };
  if (details?.firstPublishedOn) return { kind: 'first_published', date: details.firstPublishedOn };
  return details?.kind === 'spoken' ? null : { kind: 'untyped', date: primary };
}

type CandidateStatus = 'ready' | 'duplicate' | 'needs_review' | 'imported' | 'updated';
type CandidateResult = { index: number; status: CandidateStatus; reason?: string; viewpointId?: string };

export async function reviewCandidates(rows: unknown[], adminUid?: string, mode: 'batch' | 'manual-source' = 'batch') {
  await ensureDatabaseSeeded();
  return db.transaction(async tx => {
    // Serialize confirmations so every retry checks the records committed by the previous confirmation.
    if (adminUid) await tx.execute(sourceIngestionLock);
    const [people, rawRows, existing] = await Promise.all([
      tx.select({ id: leaders.id, name: leaders.name, nameCn: leaders.nameCn }).from(leaders),
      tx.select({ id: rawContents.id, url: rawContents.sourceUrl, text: rawContents.rawText })
        .from(rawContents).orderBy(asc(rawContents.createdAt), asc(rawContents.id)),
      tx.select({
        id: atomicViewpoints.id, leader: atomicViewpoints.leaderId, raw: atomicViewpoints.rawContentId,
        quote: atomicViewpoints.evidenceQuote, publishedAt: atomicViewpoints.publishedAt,
        dateVerified: atomicViewpoints.sourceDateVerified, details: atomicViewpoints.dateDetails,
      }).from(atomicViewpoints),
    ]);
    const sourceByKey = new Map<string, typeof rawRows[number]>();
    const keyById = new Map<string, string>();
    for (const raw of rawRows) {
      const key = sourceKey(raw.url);
      if (!sourceByKey.has(key)) sourceByKey.set(key, raw);
      keyById.set(raw.id, key);
    }
    const quoteKey = (leaderId: string, key: string, quote: string) =>
      JSON.stringify([leaderId, key, normalizeText(quote)]);
    const seen = new Map<string, { id?: string; verified: boolean }>();
    const confirmedDays = new Map<string, Set<string>>();
    const dateKey = (key: string, kind: string) => JSON.stringify([key, kind]);
    for (const row of existing) {
      const key = row.raw && keyById.get(row.raw);
      if (!key) continue;
      const fingerprint = quoteKey(row.leader, key, row.quote);
      if (!seen.has(fingerprint) || row.dateVerified) seen.set(fingerprint, { id: row.id, verified: row.dateVerified });
      const linked = row.dateVerified && linkedPublication(publicationDate(row.publishedAt), row.details);
      if (linked) {
        const bucket = dateKey(key, linked.kind);
        const days = confirmedDays.get(bucket) ?? new Set<string>();
        days.add(linked.date);
        confirmedDays.set(bucket, days);
      }
    }

    const results: CandidateResult[] = [];
    const today = publicationDate(new Date());
    for (const [index, input] of rows.entries()) {
      const manualSource = mode === 'manual-source';
      const parsed = (manualSource ? ManualSourceCandidateSchema : CandidateSchema).safeParse(input);
      if (!parsed.success) {
        const fields = new Set(parsed.error.issues.map(issue => fieldLabels[String(issue.path[0])] ?? '记录格式'));
        results.push({ index, status: 'needs_review', reason: `请核对${[...fields].join('、')}` });
        continue;
      }
      const candidate = parsed.data;
      const name = normalizeText(candidate.leaderName).toLowerCase();
      const matches = people.filter(person =>
        [person.name, person.nameCn].some(value => value && normalizeText(value).toLowerCase() === name));
      if (matches.length !== 1) {
        results.push({ index, status: 'needs_review', reason: '人物姓名未能唯一匹配，请使用人物库中的完整姓名。' });
        continue;
      }
      if (candidate.publishedAt > today) {
        results.push({ index, status: 'needs_review', reason: '原始发布日期晚于今天。' });
        continue;
      }

      const dateProblem = dateDetailsError(candidate.dateDetails, candidate.publishedAt);
      if (dateProblem) {
        results.push({ index, status: 'needs_review', reason: dateProblem });
        continue;
      }
      const leaderId = matches[0].id;
      const sourceDateVerified = 'sourceDateVerified' in candidate ? candidate.sourceDateVerified : true;
      const context = candidate.rawText || candidate.evidenceQuote;
      const sourceUrl = candidate.sourceUrl || `manual://supplement/${createHash('sha256').update(normalizeText(candidate.evidenceQuote)).digest('hex')}`;
      const key = sourceKey(sourceUrl);
      const fingerprint = quoteKey(leaderId, key, candidate.evidenceQuote);
      const existingQuote = seen.get(fingerprint);
      const canUpgrade = Boolean(existingQuote?.id && !existingQuote.verified && sourceDateVerified);
      if (existingQuote && !canUpgrade) {
        results.push({ index, status: 'duplicate', viewpointId: existingQuote.id, reason: '同一人物在同一来源已有这段原话。' });
        continue;
      }
      const publication = linkedPublication(candidate.publishedAt, candidate.dateDetails);
      const dateBucket = publication ? dateKey(key, publication.kind) : null;
      const days = dateBucket ? confirmedDays.get(dateBucket) : undefined;
      if (publication?.date && days?.size && !days.has(publication.date)) {
        results.push({ index, status: 'needs_review', reason: '该来源已有不同的已核对发布日期，请先核对出处。' });
        continue;
      }
      const proof = 'originalText' in candidate ? candidate.originalText : candidate.rawText;
      if (proof && !normalizeText(proof).includes(normalizeText(candidate.evidenceQuote))) {
        results.push({ index, status: 'needs_review', reason: '提供的原文上下文中找不到这段引文。' });
        continue;
      }
      if (!days && sourceDateVerified && dateBucket && publication) {
        confirmedDays.set(dateBucket, new Set([publication.date]));
      }
      if (!adminUid) {
        seen.set(fingerprint, { id: existingQuote?.id, verified: sourceDateVerified });
        results.push({ index, status: 'ready', viewpointId: existingQuote?.id,
          reason: canUpgrade ? '将核对并更新已有观点，保留原记录和收藏。' : undefined });
        continue;
      }

      const publishedAt = new Date(`${candidate.publishedAt || today}T00:00:00+08:00`);
      if (canUpgrade && existingQuote?.id) {
        await tx.update(atomicViewpoints).set({ publishedAt, sourceDateVerified: true, dateDetails: candidate.dateDetails })
          .where(eq(atomicViewpoints.id, existingQuote.id));
        seen.set(fingerprint, { id: existingQuote.id, verified: true });
        results.push({ index, status: 'updated', viewpointId: existingQuote.id });
        continue;
      }
      let raw = sourceByKey.get(key);
      if (!raw) {
        [raw] = await tx.insert(rawContents).values({
          leaderId, platform: candidate.platform, sourceUrl,
          title: candidate.sourceTitle, rawText: context,
          publishedAt: publication?.date ? new Date(`${publication.date}T00:00:00+08:00`) : publishedAt,
          createdByUid: adminUid,
        }).returning({ id: rawContents.id, url: rawContents.sourceUrl, text: rawContents.rawText });
        sourceByKey.set(key, raw);
      } else if (!normalizeText(raw.text).includes(normalizeText(context))) {
        const [updatedRaw] = await tx.update(rawContents)
          .set({ rawText: sql`case when strpos(${rawContents.rawText}, ${context}) > 0 then ${rawContents.rawText}
            else concat_ws(E'\\n\\n', nullif(${rawContents.rawText}, ''), ${context}::text) end` })
          .where(eq(rawContents.id, raw.id))
          .returning({ id: rawContents.id, url: rawContents.sourceUrl, text: rawContents.rawText });
        raw = updatedRaw;
        sourceByKey.set(key, raw);
      }
      const [inserted] = await tx.insert(atomicViewpoints).values({
        leaderId, rawContentId: raw.id, publishedAt, sourceDateVerified, dateDetails: candidate.dateDetails,
        summary: candidate.summary, evidenceQuote: candidate.evidenceQuote,
        evidenceTranslation: candidate.evidenceTranslation || null,
        videoTimestampSec: candidate.videoTimestampSec ?? null,
        sourceCitation: candidate.sourceCitation || candidate.sourceTitle,
        viewpointType: candidate.viewpointType, domainTag: candidate.domainTag,
        timeHorizon: candidate.timeHorizon, targetYear: candidate.targetYear ?? null,
      }).returning({ id: atomicViewpoints.id });
      seen.set(fingerprint, { id: inserted.id, verified: sourceDateVerified });
      results.push({ index, status: 'imported', viewpointId: inserted.id });
    }

    return {
      rows: results,
      imported: results.filter(row => row.status === 'imported').length,
      updated: results.filter(row => row.status === 'updated').length,
      duplicates: results.filter(row => row.status === 'duplicate').length,
      needsReview: results.filter(row => row.status === 'needs_review').length,
    };
  });
}
