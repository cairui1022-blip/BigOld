import { and, asc, count, desc, eq, gte, inArray, lt, lte, ne, or, sql } from 'drizzle-orm';
import { db, sourceIngestionLock } from './index.ts';
import {
  atomicViewpoints,
  leaderChatMessages,
  leaders,
  notebookItems,
  paperProductBridges,
  rawContents,
  researchNotebooks,
  userWatchlists,
  type CoreValueItem,
  type LeaderSkillConfig,
} from './schema.ts';
import { ensureDatabaseSeeded } from './seed.ts';
import { knownLegacySourceDate } from './seedProvenanceFix.ts';
import { getLeaderBiography } from './leaderBiographies.ts';
import { resolveLeaderPortrait } from './leaderPortraits.ts';
import { buildDefaultLeaderSkill } from './leaderSkillsSeed.ts';
import {
  DOMAIN_TAGS,
  MATRIX_HORIZONS,
  type BridgeStage,
  type DomainTag,
  type MatrixHorizon,
  type NotebookItemType,
  type PlatformType,
  type TimeHorizon,
  type VerificationStatus,
  type ViewpointType,
} from '../lib/constants.ts';
import { publicEvidenceUrl, sourceKey } from '../lib/sourceEvidence.ts';
import { dateDetailsError, type DateDetails } from '../lib/viewpointDates.ts';
import { publicationDate, publicationWindow } from '../lib/publicationWindow.ts';
import { hasReviewEvidence } from '../lib/format.ts';
import { buildForecastTimeline, FORECAST_AS_OF, forecastWindowKey, verifiedForecastProgress } from '../lib/forecastTimeline.ts';
import type {
  CoverageResponse,
  HorizonMatrixResponse,
  LeaderChatMessageRecord,
  LeaderProfileResponse,
  LeaderRecord,
  NotebookItemRecord,
  PaperProductBridgeRecord,
  PkComparisonResponse,
  ResearchNotebookRecord,
  TrackRecordSummary,
  ViewpointRecord,
  WatchlistConfig,
  WeeklyDigestResponse,
} from '../types/research.ts';

function toViewpointRecord(row: {
  vp: typeof atomicViewpoints.$inferSelect;
  leader: typeof leaders.$inferSelect;
  raw: typeof rawContents.$inferSelect | null;
}): ViewpointRecord {
  return {
    id: row.vp.id,
    leaderId: row.vp.leaderId,
    rawContentId: row.vp.rawContentId,
    summary: row.vp.summary,
    evidenceQuote: row.vp.evidenceQuote,
    evidenceTranslation: row.vp.evidenceTranslation,
    videoTimestampSec: row.vp.videoTimestampSec,
    screenshotUrl: row.vp.screenshotUrl ?? null,
    sourceCitation: row.vp.sourceCitation ?? null,
    viewpointType: row.vp.viewpointType as ViewpointType,
    domainTag: row.vp.domainTag as DomainTag,
    timeHorizon: row.vp.timeHorizon as TimeHorizon,
    targetYear: row.vp.targetYear,
    reasoningPremise: row.vp.reasoningPremise,
    verificationStatus: (row.vp.verificationStatus || 'pending') as VerificationStatus,
    verificationNote: row.vp.verificationNote ?? null,
    verificationEvidenceUrl: row.vp.verificationEvidenceUrl ?? null,
    createdAt: row.vp.createdAt.toISOString(),
    verifiedAt: row.vp.verifiedAt ? row.vp.verifiedAt.toISOString() : null,
    publishedAt: row.vp.publishedAt.toISOString(),
    sourceDateVerified: Boolean(row.raw && row.vp.sourceDateVerified),
    dateDetails: row.vp.dateDetails,
    sourcePublishedDate: row.raw && row.vp.sourceDateVerified
      ? publicationDate(row.vp.publishedAt)
      : row.raw ? knownLegacySourceDate(row.raw.sourceUrl) : null,
    leader: {
      id: row.leader.id,
      name: row.leader.name,
      nameCn: row.leader.nameCn,
      title: row.leader.title,
      company: row.leader.company,
      avatarInitials: row.leader.avatarInitials,
      avatarTone: row.leader.avatarTone,
      avatarUrl: resolveLeaderPortrait(row.leader.name, row.leader.avatarUrl).url,
      xHandle: row.leader.xHandle,
    },
    source: row.raw
      ? {
          id: row.raw.id,
          platform: row.raw.platform as PlatformType,
          sourceUrl: row.raw.sourceUrl,
          title: row.raw.title,
          rawText: row.raw.rawText,
        }
      : null,
  };
}

export async function listLeaders(): Promise<LeaderRecord[]> {
  try {
    await ensureDatabaseSeeded();
    const allLeaders = await db.select().from(leaders).orderBy(leaders.name);
    const allVps = await db
      .select({
        leaderId: atomicViewpoints.leaderId,
        publishedAt: atomicViewpoints.publishedAt,
        sourceDateVerified: atomicViewpoints.sourceDateVerified,
      })
      .from(atomicViewpoints);

    const stats = new Map<string, { count: number; latest: Date | null }>();
    for (const v of allVps) {
      const cur = stats.get(v.leaderId) ?? { count: 0, latest: null };
      cur.count += 1;
      if (v.sourceDateVerified && (!cur.latest || v.publishedAt > cur.latest)) {
        cur.latest = v.publishedAt;
      }
      stats.set(v.leaderId, cur);
    }

    return allLeaders.map((l) => {
      const st = stats.get(l.id);
      return {
        id: l.id,
        name: l.name,
        nameCn: l.nameCn,
        title: l.title,
        company: l.company,
        category: l.category,
        avatarInitials: l.avatarInitials,
        avatarTone: l.avatarTone,
        avatarUrl: resolveLeaderPortrait(l.name, l.avatarUrl).url,
        xHandle: l.xHandle,
        youtubeKeywords: l.youtubeKeywords ?? [],
        coreValues: (l.coreValues ?? []) as CoreValueItem[],
        skillConfig: l.skillConfig ?? buildDefaultLeaderSkill(l),
        viewpointCount: st?.count ?? 0,
        latestPublishedAt: st?.latest ? st.latest.toISOString() : null,
      };
    });
  } catch (error) {
    console.error('listLeaders failed:', error);
    throw new Error('加载大佬列表失败，请稍后重试。', { cause: error });
  }
}

export async function getPeopleCoverage(now = new Date()): Promise<CoverageResponse> {
  await ensureDatabaseSeeded();
  const through = publicationDate(now);
  const start = new Date(`${through}T12:00:00+08:00`);
  const month = start.getUTCMonth();
  start.setUTCFullYear(start.getUTCFullYear() - 2);
  if (start.getUTCMonth() !== month) start.setUTCDate(0);
  const from = publicationDate(start);
  const [people, viewpoints] = await Promise.all([
    db.select({ id: leaders.id, name: leaders.name, nameCn: leaders.nameCn, category: leaders.category }).from(leaders),
    db.select({
      leaderId: atomicViewpoints.leaderId,
      date: atomicViewpoints.publishedAt,
      verified: atomicViewpoints.sourceDateVerified,
      platform: rawContents.platform,
      url: rawContents.sourceUrl,
    }).from(atomicViewpoints).leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id)),
  ]);
  const stats = new Map(people.map(person => [person.id, {
    viewpoints: 0, recentVerified: 0, independent: new Set<string>(), platforms: new Set<PlatformType>(),
    latestPublishedDate: null as string | null,
  }]));
  for (const viewpoint of viewpoints) {
    const person = stats.get(viewpoint.leaderId);
    if (!person) continue;
    person.viewpoints += 1;
    if (!viewpoint.verified || !viewpoint.url || !publicEvidenceUrl(viewpoint.url)) continue;
    const date = publicationDate(viewpoint.date);
    if (date > through) continue;
    if (!person.latestPublishedDate || date > person.latestPublishedDate) person.latestPublishedDate = date;
    if (date < from) continue;
    person.recentVerified += 1;
    person.independent.add(sourceKey(viewpoint.url));
    if (viewpoint.platform) person.platforms.add(viewpoint.platform as PlatformType);
  }
  return {
    from, through,
    people: people.map(person => {
      const row = stats.get(person.id)!;
      return { ...person, viewpoints: row.viewpoints, recentVerified: row.recentVerified,
        independentSources: row.independent.size, platforms: [...row.platforms], latestPublishedDate: row.latestPublishedDate };
    }),
  };
}

export async function createLeader(input: {
  name: string;
  nameCn?: string | null;
  title: string;
  company: string;
  category: string;
  avatarUrl?: string | null;
  xHandle?: string | null;
  youtubeKeywords?: string[];
  coreValues?: CoreValueItem[];
}): Promise<LeaderRecord> {
  try {
    await ensureDatabaseSeeded();
    const initials = input.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? '')
      .join('') || 'LD';
    const tones = ['slate', 'blue', 'emerald', 'indigo', 'amber', 'zinc', 'teal'];
    const avatarTone = tones[input.name.length % tones.length];

    const defaultSkill = buildDefaultLeaderSkill({
      name: input.name.trim(),
      nameCn: input.nameCn?.trim() || null,
      title: input.title.trim(),
      company: input.company.trim(),
      category: input.category.trim(),
      coreValues: input.coreValues ?? [],
    });

    const [created] = await db
      .insert(leaders)
      .values({
        name: input.name.trim(),
        nameCn: input.nameCn?.trim() || null,
        title: input.title.trim(),
        company: input.company.trim(),
        category: input.category.trim(),
        avatarInitials: initials,
        avatarTone,
        avatarUrl: input.avatarUrl?.trim() || null,
        xHandle: input.xHandle?.trim() || null,
        youtubeKeywords: input.youtubeKeywords ?? [],
        coreValues: input.coreValues ?? [],
        skillConfig: defaultSkill,
      })
      .returning();

    return {
      id: created.id,
      name: created.name,
      nameCn: created.nameCn,
      title: created.title,
      company: created.company,
      category: created.category,
      avatarInitials: created.avatarInitials,
      avatarTone: created.avatarTone,
      avatarUrl: created.avatarUrl ?? null,
      xHandle: created.xHandle,
      youtubeKeywords: created.youtubeKeywords ?? [],
      coreValues: (created.coreValues ?? []) as CoreValueItem[],
      skillConfig: created.skillConfig ?? defaultSkill,
      viewpointCount: 0,
      latestPublishedAt: null,
    };
  } catch (error) {
    console.error('createLeader failed:', error);
    throw new Error('新增大佬失败，请检查字段后重试。', { cause: error });
  }
}

export async function updateLeaderAvatar(
  id: string,
  avatarUrl: string | null
): Promise<boolean> {
  try {
    await ensureDatabaseSeeded();
    const updated = await db
      .update(leaders)
      // An empty URL explicitly clears a bundled portrait. Null allows the bundled default.
      .set({ avatarUrl: avatarUrl?.trim() ?? '' })
      .where(eq(leaders.id, id))
      .returning({ id: leaders.id });
    return updated.length > 0;
  } catch (error) {
    console.error('updateLeaderAvatar failed:', error);
    throw new Error('更新大佬头像失败。', { cause: error });
  }
}

export async function deleteLeader(id: string): Promise<boolean> {
  try {
    await ensureDatabaseSeeded();
    const deleted = await db.delete(leaders).where(eq(leaders.id, id)).returning({ id: leaders.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('deleteLeader failed:', error);
    throw new Error('删除大佬失败。', { cause: error });
  }
}

interface ViewpointFilters {
  dateBasis?: 'source' | 'recorded';
  day?: string;
  days?: number | null;
  asOf?: Date;
  domainTag?: string | null;
  leaderIds?: string[];
  viewpointType?: string | null;
  timeHorizon?: string | null;
  timeHorizons?: string[];
  platform?: string | null;
  search?: string | null;
  verification?: 'reviewed' | 'pending' | null;
  watchLeaderIds?: string[];
  watchDomains?: string[];
}

function viewpointQuery(filters: ViewpointFilters) {
  const conditions = [];
  const dateColumn = filters.dateBasis === 'recorded' ? atomicViewpoints.createdAt : atomicViewpoints.publishedAt;
  if (filters.day || (filters.days && filters.days > 0)) {
    if (filters.dateBasis !== 'recorded') conditions.push(eq(atomicViewpoints.sourceDateVerified, true));
    if (filters.day) {
      const start = new Date(`${filters.day}T00:00:00+08:00`);
      const nextDay = new Date(start.getTime() + 86_400_000);
      conditions.push(gte(dateColumn, start), lt(dateColumn, nextDay));
    } else {
      const { start, end } = publicationWindow(filters.days!, filters.asOf);
      conditions.push(gte(dateColumn, start), lte(dateColumn, end));
    }
  }
  if (filters.domainTag && filters.domainTag !== 'all') conditions.push(eq(atomicViewpoints.domainTag, filters.domainTag));
  if (filters.leaderIds?.length) conditions.push(inArray(atomicViewpoints.leaderId, filters.leaderIds));
  if (filters.viewpointType && filters.viewpointType !== 'all') conditions.push(eq(atomicViewpoints.viewpointType, filters.viewpointType));
  if (filters.timeHorizons?.length) conditions.push(inArray(atomicViewpoints.timeHorizon, filters.timeHorizons));
  else if (filters.timeHorizon && filters.timeHorizon !== 'all') conditions.push(eq(atomicViewpoints.timeHorizon, filters.timeHorizon));
  if (filters.platform && filters.platform !== 'all') conditions.push(eq(rawContents.platform, filters.platform));
  if (filters.verification === 'reviewed') conditions.push(
    ne(atomicViewpoints.verificationStatus, 'pending'), eq(atomicViewpoints.viewpointType, 'prediction')
  );
  if (filters.verification === 'pending') conditions.push(eq(atomicViewpoints.verificationStatus, 'pending'), eq(atomicViewpoints.viewpointType, 'prediction'));
  if (filters.watchLeaderIds || filters.watchDomains) {
    conditions.push(or(
      filters.watchLeaderIds?.length ? inArray(atomicViewpoints.leaderId, filters.watchLeaderIds) : undefined,
      filters.watchDomains?.length ? inArray(atomicViewpoints.domainTag, filters.watchDomains) : undefined
    ) ?? sql`false`);
  }

  const term = filters.search?.trim().toLowerCase();
  if (term) {
    const fields = [
      atomicViewpoints.summary, atomicViewpoints.evidenceQuote, atomicViewpoints.evidenceTranslation,
      atomicViewpoints.reasoningPremise, leaders.name, leaders.nameCn, leaders.company,
      atomicViewpoints.domainTag, atomicViewpoints.sourceCitation, rawContents.title,
    ];
    conditions.push(or(...fields.map(field => sql`strpos(lower(${field}), ${term}) > 0`)));
  }
  return and(...conditions);
}

async function readViewpoints(filters: ViewpointFilters, pagination?: { limit: number; offset: number }) {
  await ensureDatabaseSeeded();
  const condition = viewpointQuery(filters);
  const order = filters.dateBasis === 'recorded'
    ? [desc(atomicViewpoints.createdAt), desc(atomicViewpoints.id)]
    : [desc(atomicViewpoints.sourceDateVerified), desc(atomicViewpoints.publishedAt),
      desc(atomicViewpoints.createdAt), desc(atomicViewpoints.id)];
  const query = db.select({ vp: atomicViewpoints, leader: leaders, raw: rawContents })
    .from(atomicViewpoints)
    .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
    .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
    .where(condition)
    .orderBy(...order);
  if (!pagination) {
    const rows = await query;
    return { viewpoints: rows.map(toViewpointRecord), total: rows.length };
  }
  const [rows, [result]] = await Promise.all([
    query.limit(pagination.limit).offset(pagination.offset),
    db.select({ total: count() }).from(atomicViewpoints)
      .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
      .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
      .where(condition),
  ]);
  return { viewpoints: rows.map(toViewpointRecord), total: result.total };
}

export async function listViewpoints(filters: ViewpointFilters): Promise<ViewpointRecord[]> {
  return (await readViewpoints(filters)).viewpoints;
}

export function listViewpointPage(filters: ViewpointFilters, limit: number, offset: number) {
  return readViewpoints(filters, { limit, offset });
}

export async function getViewpoint(id: string) {
  await ensureDatabaseSeeded();
  const [row] = await db.select({ vp: atomicViewpoints, leader: leaders, raw: rawContents })
    .from(atomicViewpoints).innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
    .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
    .where(eq(atomicViewpoints.id, id)).limit(1);
  return row ? toViewpointRecord(row) : null;
}

export async function listViewpointsWithEmbeddings(): Promise<
  Array<ViewpointRecord & { embedding: number[] | null }>
> {
  try {
    await ensureDatabaseSeeded();
    const rows = await db
      .select({
        vp: atomicViewpoints,
        leader: leaders,
        raw: rawContents,
      })
      .from(atomicViewpoints)
      .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
      .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
      .orderBy(desc(atomicViewpoints.publishedAt));

    return rows.map((row) => ({
      ...toViewpointRecord(row),
      embedding: (row.vp.embedding as number[] | null) ?? null,
    }));
  } catch (error) {
    console.error('listViewpointsWithEmbeddings failed:', error);
    throw new Error('检索知识库失败。', { cause: error });
  }
}

export async function getLeaderProfile(leaderId: string): Promise<LeaderProfileResponse | null> {
  try {
    await ensureDatabaseSeeded();
    const [leader] = await db.select().from(leaders).where(eq(leaders.id, leaderId)).limit(1);
    if (!leader) return null;

    const rows = await db
      .select({
        vp: atomicViewpoints,
        leader: leaders,
        raw: rawContents,
      })
      .from(atomicViewpoints)
      .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
      .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
      .where(eq(atomicViewpoints.leaderId, leaderId))
      .orderBy(desc(atomicViewpoints.publishedAt));

    const allViewpoints = rows.map(toViewpointRecord);

    const forecastTimeline = buildForecastTimeline(allViewpoints);
    const roadmap = Object.fromEntries(MATRIX_HORIZONS.map(horizon => [
      horizon,
      forecastTimeline.windows.find(window => window.key === forecastWindowKey(horizon))!.entries.map(entry => entry.viewpoint),
    ])) as LeaderProfileResponse['roadmap'];

    // Group chronologically ascending by domain -> year for Opinion Evolution Timeline
    const domainYearMap = new Map<string, Map<number, ViewpointRecord[]>>();
    const sortedAsc = [...allViewpoints].sort(
      (a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
    );
    for (const v of sortedAsc) {
      const year = v.sourceDateVerified ? Number(v.sourcePublishedDate?.slice(0, 4)) : 0;
      if (!domainYearMap.has(v.domainTag)) {
        domainYearMap.set(v.domainTag, new Map());
      }
      const yearMap = domainYearMap.get(v.domainTag)!;
      if (!yearMap.has(year)) {
        yearMap.set(year, []);
      }
      yearMap.get(year)!.push(v);
    }

    const evolutionByDomain: LeaderProfileResponse['evolutionByDomain'] = {};
    for (const [domain, yearMap] of domainYearMap.entries()) {
      evolutionByDomain[domain] = Array.from(yearMap.entries())
        .sort(([a], [b]) => (a || Infinity) - (b || Infinity))
        .map(([year, vps]) => ({ year, viewpoints: vps }));
    }

    const calibratedViewpoints = allViewpoints.filter(
      (v) => v.sourceDateVerified && v.viewpointType === 'prediction' && v.verificationStatus !== 'pending'
    );
    const evidencedReviews = calibratedViewpoints.filter(v => v.sourceDateVerified && verifiedForecastProgress(v, FORECAST_AS_OF));
    const trackRecord: TrackRecordSummary = {
      totalCalibrated: evidencedReviews.length,
      fulfilled: evidencedReviews.filter((v) => v.verificationStatus === 'fulfilled').length,
      partiallyMet: evidencedReviews.filter((v) => v.verificationStatus === 'partially_met').length,
      delayed: evidencedReviews.filter((v) => v.verificationStatus === 'delayed').length,
      falsified: evidencedReviews.filter((v) => v.verificationStatus === 'falsified').length,
      pending: allViewpoints.filter(
        (v) => v.verificationStatus === 'pending' && v.viewpointType === 'prediction'
      ).length,
      calibratedViewpoints,
    };

    const portrait = resolveLeaderPortrait(leader.name, leader.avatarUrl);
    return {
      biography: getLeaderBiography(leader.name),
      portraitCredit: portrait.credit,
      leader: {
        id: leader.id,
        name: leader.name,
        nameCn: leader.nameCn,
        title: leader.title,
        company: leader.company,
        category: leader.category,
        avatarInitials: leader.avatarInitials,
        avatarTone: leader.avatarTone,
        avatarUrl: portrait.url,
        xHandle: leader.xHandle,
        youtubeKeywords: leader.youtubeKeywords ?? [],
        coreValues: (leader.coreValues ?? []) as CoreValueItem[],
        skillConfig: leader.skillConfig ?? buildDefaultLeaderSkill(leader),
        viewpointCount: allViewpoints.length,
        latestPublishedAt: allViewpoints.find(v => v.sourceDateVerified)?.publishedAt ?? null,
      },
      forecastTimeline,
      roadmap,
      evolutionByDomain,
      trackRecord,
      allViewpoints,
    };
  } catch (error) {
    console.error('getLeaderProfile failed:', error);
    throw new Error('加载大佬主页失败。', { cause: error });
  }
}

export async function getHorizonMatrix(params: {
  timeHorizon: MatrixHorizon;
  domainTag?: string;
  leaderIds?: string[];
}): Promise<HorizonMatrixResponse> {
  try {
    const domain = DOMAIN_TAGS.find(tag => tag === params.domainTag);
    const idSet = new Set(params.leaderIds);
    const [allLeaders, viewpoints] = await Promise.all([listLeaders(), listViewpoints({ domainTag: domain })]);
    const timeline = buildForecastTimeline(idSet.size ? viewpoints.filter(v => idSet.has(v.leaderId)) : viewpoints);
    const window = timeline.windows.find(item => item.key === forecastWindowKey(params.timeHorizon))!;
    const activeDomains = domain ? [domain] : [...DOMAIN_TAGS];
    const leaderSet = new Set(window.entries.map(entry => entry.viewpoint.leaderId));
    const activeLeaders = allLeaders.filter(leader => (idSet.size ? idSet : leaderSet).has(leader.id));
    const cells = Object.fromEntries(activeDomains.map(tag => [tag, Object.fromEntries(
      activeLeaders.map(leader => [leader.id, [] as ViewpointRecord[]]),
    )]));
    for (const { viewpoint } of window.entries) {
      cells[viewpoint.domainTag][viewpoint.leaderId].push(viewpoint);
    }

    return {
      timeHorizon: params.timeHorizon,
      timeline,
      targetLabel: `${window.from} 至 ${window.through}`,
      leaders: activeLeaders,
      domains: activeDomains,
      cells,
      synthesis: { consensus: [], divergence: [], updatedAt: null },
    };
  } catch (error) {
    console.error('getHorizonMatrix failed:', error);
    throw new Error('加载年限对比矩阵失败。', { cause: error });
  }
}

export async function getPkComparison(params: {
  leaderAId: string;
  leaderBId: string;
  domainTag?: string;
}): Promise<PkComparisonResponse | null> {
  try {
    await ensureDatabaseSeeded();
    const allLeaders = await listLeaders();
    const leaderA = allLeaders.find((l) => l.id === params.leaderAId);
    const leaderB = allLeaders.find((l) => l.id === params.leaderBId);
    if (!leaderA || !leaderB) return null;

    const filterDomain = params.domainTag && params.domainTag !== 'all' ? params.domainTag : null;
    const viewpointsA = await listViewpoints({
      leaderIds: [leaderA.id],
      domainTag: filterDomain,
    });
    const viewpointsB = await listViewpoints({
      leaderIds: [leaderB.id],
      domainTag: filterDomain,
    });

    return {
      domainTag: (filterDomain ?? 'all') as DomainTag | 'all',
      leaderA,
      leaderB,
      viewpointsA,
      viewpointsB,
    };
  } catch (error) {
    console.error('getPkComparison failed:', error);
    throw new Error('加载双人 PK 对比失败。', { cause: error });
  }
}

export class PredictionReviewValidationError extends Error {}
export class SourceEditValidationError extends Error {}

export async function updateViewpoint(
  id: string,
  patch: {
    summary?: string;
    evidenceQuote?: string;
    evidenceTranslation?: string | null;
    videoTimestampSec?: number | null;
    screenshotUrl?: string | null;
    sourceCitation?: string | null;
    sourceUrl?: string;
    sourceEditScope?: 'viewpoint' | 'shared';
    publishedAt?: string;
    dateDetails?: DateDetails | null;
    sourceDateVerified?: boolean;
    viewpointType?: ViewpointType;
    domainTag?: DomainTag;
    timeHorizon?: TimeHorizon;
    targetYear?: number | null;
    reasoningPremise?: string | null;
    verificationStatus?: VerificationStatus;
    verificationNote?: string | null;
    verificationEvidenceUrl?: string | null;
  }
): Promise<ViewpointRecord | null> {
  try {
    await ensureDatabaseSeeded();
    return await db.transaction(async tx => {
      if (patch.sourceUrl) await tx.execute(sourceIngestionLock);
      const [existing] = await tx.select().from(atomicViewpoints)
        .where(eq(atomicViewpoints.id, id)).for('update').limit(1);
      if (!existing) return null;

      const status = patch.verificationStatus ?? existing.verificationStatus;
      const note = patch.verificationNote === undefined ? existing.verificationNote : patch.verificationNote?.trim() || null;
      const evidenceUrl = patch.verificationEvidenceUrl === undefined
        ? existing.verificationEvidenceUrl : patch.verificationEvidenceUrl?.trim() || null;
      const resultChanged = status !== existing.verificationStatus
        || (note?.trim() || null) !== (existing.verificationNote?.trim() || null)
        || (evidenceUrl?.trim() || null) !== (existing.verificationEvidenceUrl?.trim() || null)
        || (patch.viewpointType === 'prediction' && existing.viewpointType !== 'prediction');
      if ((patch.viewpointType ?? existing.viewpointType) === 'prediction' && status !== 'pending'
          && resultChanged && !hasReviewEvidence({ verificationNote: note, verificationEvidenceUrl: evidenceUrl })) {
        throw new PredictionReviewValidationError('保存预测复盘结果需要填写核验说明和公开的 HTTP(S) 佐证链接。');
      }

      const { sourceUrl, sourceEditScope, publishedAt, ...fields } = patch;
      const updatePayload: Partial<typeof atomicViewpoints.$inferInsert> = {
        ...fields,
        verificationNote: patch.verificationNote === undefined ? undefined : note,
        verificationEvidenceUrl: patch.verificationEvidenceUrl === undefined ? undefined : evidenceUrl,
      };
      if (publishedAt !== undefined && publishedAt !== publicationDate(existing.publishedAt)) updatePayload.publishedAt = new Date(`${publishedAt}T00:00:00+08:00`);
      if (fields.dateDetails === undefined && (updatePayload.publishedAt || sourceUrl)) {
        updatePayload.dateDetails = {};
      }
      if (updatePayload.dateDetails !== undefined) {
        const problem = dateDetailsError(updatePayload.dateDetails, publishedAt ?? publicationDate(existing.publishedAt));
        if (problem) throw new SourceEditValidationError(problem);
      }
      if (patch.sourceDateVerified === undefined && (fields.dateDetails !== undefined || sourceUrl !== undefined
          || (patch.evidenceQuote !== undefined && patch.evidenceQuote !== existing.evidenceQuote)
          || (publishedAt !== undefined && publishedAt !== publicationDate(existing.publishedAt)))) {
        updatePayload.sourceDateVerified = false;
      }
      if (resultChanged) updatePayload.verifiedAt = status === 'pending' ? null : new Date();
      let revisedSourceId = existing.rawContentId;
      if (sourceUrl) {
        const [old] = existing.rawContentId
          ? await tx.select().from(rawContents).where(eq(rawContents.id, existing.rawContentId)).limit(1)
          : [];
        if (sourceUrl !== old?.sourceUrl) {
          const [destination] = await tx.select({ id: rawContents.id }).from(rawContents)
            .where(eq(rawContents.sourceUrl, sourceUrl)).limit(1);
          if (sourceEditScope === 'shared' && old) {
            if (destination) throw new SourceEditValidationError('该链接已在来源库。可选择只修改当前引文。');
            await tx.update(rawContents).set({ sourceUrl }).where(eq(rawContents.id, old.id));
            await tx.update(atomicViewpoints).set({ sourceDateVerified: false, dateDetails: {} })
              .where(and(eq(atomicViewpoints.rawContentId, old.id), ne(atomicViewpoints.id, id)));
          } else if (destination) {
            revisedSourceId = destination.id;
          } else {
            const [newSource] = await tx.insert(rawContents).values({
              leaderId: existing.leaderId,
              sourceUrl, platform: old?.platform ?? 'manual',
              title: fields.sourceCitation ?? null,
              rawText: fields.evidenceQuote ?? existing.evidenceQuote,
              publishedAt: updatePayload.publishedAt ?? existing.publishedAt,
            }).returning({ id: rawContents.id });
            revisedSourceId = newSource.id;
          }
          updatePayload.rawContentId = revisedSourceId;
        }
      }
      if (patch.sourceDateVerified === true) {
        const [source] = revisedSourceId ? await tx.select({ url: rawContents.sourceUrl }).from(rawContents)
          .where(eq(rawContents.id, revisedSourceId)).limit(1) : [];
        if (!source || !publicEvidenceUrl(source.url)) {
          throw new SourceEditValidationError('核对出处需要有效的公开来源链接。');
        }
        if (publicationDate(updatePayload.publishedAt ?? existing.publishedAt) > publicationDate(new Date())) {
          throw new SourceEditValidationError('原始发布日期晚于今天，请核对。');
        }
      }
      if (!revisedSourceId) updatePayload.sourceDateVerified = false;
      if (Object.values(updatePayload).some(value => value !== undefined)) {
        await tx.update(atomicViewpoints).set(updatePayload).where(eq(atomicViewpoints.id, id));
      }

      const [row] = await tx.select({ vp: atomicViewpoints, leader: leaders, raw: rawContents })
        .from(atomicViewpoints)
        .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
        .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
        .where(eq(atomicViewpoints.id, id)).limit(1);
      return row ? toViewpointRecord(row) : null;
    });
  } catch (error) {
    if (error instanceof PredictionReviewValidationError || error instanceof SourceEditValidationError) throw error;
    console.error('updateViewpoint failed:', error);
    throw new Error('更新观点失败。', { cause: error });
  }
}

export async function deleteViewpoint(id: string): Promise<boolean> {
  try {
    await ensureDatabaseSeeded();
    const deleted = await db
      .delete(atomicViewpoints)
      .where(eq(atomicViewpoints.id, id))
      .returning({ id: atomicViewpoints.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('deleteViewpoint failed:', error);
    throw new Error('删除观点失败。', { cause: error });
  }
}

export async function saveIngestedContent(params: {
  leaderId: string;
  platform: PlatformType;
  sourceUrl: string;
  title: string | null;
  rawText: string;
  publishedAt: Date;
  sourceDateVerified?: boolean;
  status: 'processed' | 'noise';
  createdByUid: string;
  viewpoints: Array<{
    summary: string;
    evidenceQuote: string;
    evidenceTranslation: string | null;
    videoTimestampSec: number | null;
    screenshotUrl?: string | null;
    sourceCitation?: string | null;
    viewpointType: ViewpointType;
    domainTag: DomainTag;
    timeHorizon: TimeHorizon;
    targetYear: number | null;
    reasoningPremise: string;
    embedding: number[] | null;
  }>;
}): Promise<{ rawContentId: string; viewpoints: ViewpointRecord[] }> {
  try {
    await ensureDatabaseSeeded();

    return await db.transaction(async tx => {
      await tx.execute(sourceIngestionLock);
      const [raw] = await tx
        .insert(rawContents)
        .values({
          leaderId: params.leaderId,
          platform: params.platform,
          sourceUrl: params.sourceUrl,
          title: params.title,
          rawText: params.rawText,
          publishedAt: params.publishedAt,
          status: params.status,
          createdByUid: params.createdByUid,
        })
        .onConflictDoUpdate({
          target: rawContents.sourceUrl,
          set: {
            rawText: sql`case when strpos(${rawContents.rawText}, ${params.rawText}) > 0 then ${rawContents.rawText}
              else concat_ws(E'\n\n', nullif(${rawContents.rawText}, ''), ${params.rawText}::text) end`,
            title: params.title,
            status: params.status,
            publishedAt: params.publishedAt,
          },
        })
        .returning();

      const existing = await tx.select({ quote: atomicViewpoints.evidenceQuote }).from(atomicViewpoints)
        .where(and(eq(atomicViewpoints.rawContentId, raw.id), eq(atomicViewpoints.leaderId, params.leaderId)));
      const normalize = (quote: string) => quote.normalize('NFKC').trim().replace(/\s+/g, ' ');
      const seen = new Set(existing.map(row => normalize(row.quote)));
      const insertedIds: string[] = [];
      for (const vp of params.viewpoints) {
        const key = normalize(vp.evidenceQuote);
        if (seen.has(key)) continue;
        seen.add(key);
        const [inserted] = await tx
          .insert(atomicViewpoints)
          .values({
            leaderId: params.leaderId,
            rawContentId: raw.id,
            summary: vp.summary,
            evidenceQuote: vp.evidenceQuote,
            evidenceTranslation: vp.evidenceTranslation,
            videoTimestampSec: vp.videoTimestampSec,
            screenshotUrl: vp.screenshotUrl ?? null,
            sourceCitation: vp.sourceCitation ?? null,
            viewpointType: vp.viewpointType,
            domainTag: vp.domainTag,
            timeHorizon: vp.timeHorizon,
            targetYear: vp.targetYear,
            reasoningPremise: vp.reasoningPremise,
            embedding: vp.embedding,
            sourceDateVerified: params.sourceDateVerified ?? false,
            publishedAt: params.publishedAt,
          })
          .returning({ id: atomicViewpoints.id });
        insertedIds.push(inserted.id);
      }

      if (insertedIds.length === 0) {
        return { rawContentId: raw.id, viewpoints: [] };
      }

      const rows = await tx
        .select({
          vp: atomicViewpoints,
          leader: leaders,
          raw: rawContents,
        })
        .from(atomicViewpoints)
        .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
        .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
        .where(inArray(atomicViewpoints.id, insertedIds));

      return {
        rawContentId: raw.id,
        viewpoints: rows.map(toViewpointRecord),
      };
    });
  } catch (error) {
    console.error('saveIngestedContent failed:', error);
    throw new Error('入库保存失败，请检查链接是否重复或稍后重试。', { cause: error });
  }
}

export async function getLeaderWithSkill(leaderId: string): Promise<{
  leader: LeaderRecord;
  skill: LeaderSkillConfig;
  viewpoints: ViewpointRecord[];
} | null> {
  try {
    await ensureDatabaseSeeded();
    const [row] = await db.select().from(leaders).where(eq(leaders.id, leaderId)).limit(1);
    if (!row) return null;

    const skill = row.skillConfig ?? buildDefaultLeaderSkill(row);
    const viewpoints = await listViewpoints({ leaderIds: [leaderId] });

    return {
      leader: {
        id: row.id,
        name: row.name,
        nameCn: row.nameCn,
        title: row.title,
        company: row.company,
        category: row.category,
        avatarInitials: row.avatarInitials,
        avatarTone: row.avatarTone,
        avatarUrl: resolveLeaderPortrait(row.name, row.avatarUrl).url,
        xHandle: row.xHandle,
        youtubeKeywords: row.youtubeKeywords ?? [],
        coreValues: (row.coreValues ?? []) as CoreValueItem[],
        skillConfig: skill,
        viewpointCount: viewpoints.length,
        latestPublishedAt: viewpoints.find(v => v.sourceDateVerified)?.publishedAt ?? null,
      },
      skill,
      viewpoints,
    };
  } catch (error) {
    console.error('getLeaderWithSkill failed:', error);
    throw new Error('加载大佬 Skill 配置失败。', { cause: error });
  }
}

export async function updateLeaderSkill(
  leaderId: string,
  skillConfig: LeaderSkillConfig
): Promise<LeaderSkillConfig | null> {
  try {
    await ensureDatabaseSeeded();
    const payload: LeaderSkillConfig = {
      ...skillConfig,
      updatedAt: new Date().toISOString(),
    };
    const [updated] = await db
      .update(leaders)
      .set({ skillConfig: payload })
      .where(eq(leaders.id, leaderId))
      .returning({ skillConfig: leaders.skillConfig });

    return updated?.skillConfig ?? null;
  } catch (error) {
    console.error('updateLeaderSkill failed:', error);
    throw new Error('保存大佬 Skill 配置失败。', { cause: error });
  }
}

export async function resetLeaderSkill(leaderId: string): Promise<LeaderSkillConfig | null> {
  try {
    await ensureDatabaseSeeded();
    const [row] = await db.select().from(leaders).where(eq(leaders.id, leaderId)).limit(1);
    if (!row) return null;

    const resetSkill: LeaderSkillConfig = {
      ...buildDefaultLeaderSkill(row),
      updatedAt: new Date().toISOString(),
    };
    const [updated] = await db
      .update(leaders)
      .set({ skillConfig: resetSkill })
      .where(eq(leaders.id, leaderId))
      .returning({ skillConfig: leaders.skillConfig });

    return updated?.skillConfig ?? null;
  } catch (error) {
    console.error('resetLeaderSkill failed:', error);
    throw new Error('重置大佬 Skill 配置失败。', { cause: error });
  }
}

export async function listLeaderChatMessages(
  userUid: string,
  leaderId: string
): Promise<LeaderChatMessageRecord[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = await db
      .select()
      .from(leaderChatMessages)
      .where(
        and(
          eq(leaderChatMessages.userUid, userUid),
          eq(leaderChatMessages.leaderId, leaderId)
        )
      )
      .orderBy(asc(leaderChatMessages.createdAt));

    if (rows.length === 0) return [];

    const vps = await listViewpoints({ leaderIds: [leaderId] });
    const vpById = new Map(vps.map((v) => [v.id, v]));

    return rows.map((r) => {
      const ids = (r.citedViewpointIds ?? []) as string[];
      const citations = ids
        .map((id, idx) => {
          const found = vpById.get(id);
          return found ? { index: idx + 1, viewpoint: found } : null;
        })
        .filter((x): x is { index: number; viewpoint: ViewpointRecord } => x !== null);

      return {
        id: r.id,
        role: r.role as 'user' | 'assistant',
        content: r.content,
        skillName: r.skillName ?? null,
        citations,
        createdAt: r.createdAt.toISOString(),
      };
    });
  } catch (error) {
    console.error('listLeaderChatMessages failed:', error);
    throw new Error('加载对话历史失败。', { cause: error });
  }
}

export async function saveLeaderChatTurn(params: {
  userUid: string;
  leaderId: string;
  userContent: string;
  assistantContent: string;
  skillName: string;
  citedViewpointIds: string[];
}): Promise<void> {
  try {
    const now = new Date();
    const assistantTime = new Date(now.getTime() + 10);
    await db.insert(leaderChatMessages).values([
      {
        userUid: params.userUid,
        leaderId: params.leaderId,
        role: 'user',
        content: params.userContent,
        skillName: params.skillName,
        citedViewpointIds: [],
        createdAt: now,
      },
      {
        userUid: params.userUid,
        leaderId: params.leaderId,
        role: 'assistant',
        content: params.assistantContent,
        skillName: params.skillName,
        citedViewpointIds: params.citedViewpointIds,
        createdAt: assistantTime,
      },
    ]);
  } catch (error) {
    console.error('saveLeaderChatTurn failed:', error);
    throw new Error('保存对话记录失败。', { cause: error });
  }
}

export async function clearLeaderChatMessages(
  userUid: string,
  leaderId: string
): Promise<void> {
  try {
    await db
      .delete(leaderChatMessages)
      .where(
        and(
          eq(leaderChatMessages.userUid, userUid),
          eq(leaderChatMessages.leaderId, leaderId)
        )
      );
  } catch (error) {
    console.error('clearLeaderChatMessages failed:', error);
    throw new Error('清空对话历史失败。', { cause: error });
  }
}

// ============================================================
// Watchlist & Weekly Consensus-Shift Digest
// ============================================================

export async function getUserWatchlist(userUid: string): Promise<WatchlistConfig> {
  try {
    await ensureDatabaseSeeded();
    const [row] = await db
      .select()
      .from(userWatchlists)
      .where(eq(userWatchlists.userUid, userUid))
      .limit(1);

    if (!row) {
      return { leaderIds: [], domains: [], persisted: true, updatedAt: null };
    }
    return {
      leaderIds: row.leaderIds ?? [],
      domains: (row.domains ?? []) as DomainTag[],
      persisted: true,
      updatedAt: row.updatedAt.toISOString(),
    };
  } catch (error) {
    console.error('getUserWatchlist failed:', error);
    throw new Error('加载我的关注配置失败。', { cause: error });
  }
}

export async function saveUserWatchlist(
  userUid: string,
  input: { leaderIds: string[]; domains: DomainTag[] }
): Promise<WatchlistConfig> {
  try {
    await ensureDatabaseSeeded();
    const now = new Date();
    const [saved] = await db
      .insert(userWatchlists)
      .values({
        userUid,
        leaderIds: input.leaderIds,
        domains: input.domains,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: userWatchlists.userUid,
        set: {
          leaderIds: input.leaderIds,
          domains: input.domains,
          updatedAt: now,
        },
      })
      .returning();

    return {
      leaderIds: saved.leaderIds ?? [],
      domains: (saved.domains ?? []) as DomainTag[],
      persisted: true,
      updatedAt: saved.updatedAt.toISOString(),
    };
  } catch (error) {
    console.error('saveUserWatchlist failed:', error);
    throw new Error('保存我的关注配置失败。', { cause: error });
  }
}

export async function buildWeeklyDigest(params: {
  leaderIds?: string[];
  domains?: DomainTag[];
  archiveOffset?: number;
  archiveLimit?: number;
  archiveAsOf?: string;
}): Promise<WeeklyDigestResponse> {
  try {
    await ensureDatabaseSeeded();
    const allVps = await listViewpoints({});
    const leaderSet =
      params.leaderIds && params.leaderIds.length > 0 ? new Set(params.leaderIds) : null;
    const domainSet =
      params.domains && params.domains.length > 0 ? new Set(params.domains) : null;

    const scopedVps = allVps.filter((v) => {
      if (leaderSet && domainSet) {
        return leaderSet.has(v.leaderId) || domainSet.has(v.domainTag);
      }
      if (leaderSet) return leaderSet.has(v.leaderId);
      if (domainSet) return domainSet.has(v.domainTag);
      return true;
    });

    const now = params.archiveAsOf ? new Date(Math.min(Date.now(), Date.parse(params.archiveAsOf))) : new Date();
    const { start, timeZone } = publicationWindow(7, now);
    const windowStart = start.toISOString();
    const generatedAt = now.toISOString();
    const inWindow = (date: string) => date >= windowStart && date <= generatedAt;
    const recentVps = scopedVps.filter(v => v.sourceDateVerified && inWindow(v.publishedAt));
    const backfilled = scopedVps.filter(v => v.sourceDateVerified && v.publishedAt < windowStart && inWindow(v.createdAt))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
    const effectiveVps = scopedVps.filter(v => v.sourceDateVerified && v.publishedAt <= generatedAt);

    // Compare statements from the same person and domain across calendar years.
    const grouped = new Map<string, ViewpointRecord[]>();
    for (const v of effectiveVps) {
      const key = `${v.leaderId}::${v.domainTag}`;
      const list = grouped.get(key) ?? [];
      list.push(v);
      grouped.set(key, list);
    }

    const attitudeShifts: WeeklyDigestResponse['attitudeShifts'] = [];
    for (const [, vps] of grouped.entries()) {
      const sortedAsc = [...vps].sort(
        (a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
      );
      const earliest = sortedAsc[0];
      const latest = sortedAsc[sortedAsc.length - 1];
      const earlierYear = Number(earliest.sourcePublishedDate?.slice(0, 4));
      const laterYear = Number(latest.sourcePublishedDate?.slice(0, 4));
      if (laterYear > earlierYear && inWindow(latest.publishedAt)) {
        attitudeShifts.push({
          leaderId: latest.leaderId,
          leaderName: latest.leader.name,
          domainTag: latest.domainTag,
          earlierYear,
          laterYear,
          earlierViewpointId: earliest.id,
          earlierSummary: earliest.summary,
          laterSummary: latest.summary,
          shiftAnalysis: `${earlierYear} 年与 ${laterYear} 年同赛道发言对照`,
          viewpointId: latest.id,
        });
      }
    }
    attitudeShifts.sort((a, b) => b.laterYear - a.laterYear);

    // Group recent statements by domain and use one evidence link per speaker.

    const byDomain = new Map<DomainTag, ViewpointRecord[]>();
    for (const v of recentVps) {
      const arr = byDomain.get(v.domainTag) ?? [];
      arr.push(v);
      byDomain.set(v.domainTag, arr);
    }

    const convergenceSignals: WeeklyDigestResponse['convergenceSignals'] = [];
    for (const [domain, vps] of byDomain.entries()) {
      const speakerExamples = new Map<string, ViewpointRecord>();
      for (const viewpoint of vps) {
        if (!speakerExamples.has(viewpoint.leaderId)) speakerExamples.set(viewpoint.leaderId, viewpoint);
      }
      if (speakerExamples.size < 2) continue;

      const examples = [...speakerExamples.values()];
      convergenceSignals.push({
        domainTag: domain,
        signalTitle: `${domain} · ${examples.length} 位人物发言`,
        detail: `本周共收录该赛道 ${vps.length} 条公开观点。`,
        leaders: examples.map(viewpoint => viewpoint.leader.name),
        viewpointIds: examples.slice(0, 4).map(viewpoint => viewpoint.id),
      });
    }
    convergenceSignals.sort((a, b) => b.leaders.length - a.leaders.length);

    const scopeParts: string[] = [];
    if (leaderSet) scopeParts.push(`已关注 ${leaderSet.size} 位大佬`);
    if (domainSet) scopeParts.push(`已关注 ${Array.from(domainSet).join(' / ')}`);
    const scopeSummary =
      scopeParts.length > 0 ? scopeParts.join(' · ') : '全部人物与赛道';

    return {
      generatedAt,
      windowStart,
      timeZone,
      backfilled: backfilled.slice(params.archiveOffset ?? 0, params.archiveLimit === undefined
        ? undefined : (params.archiveOffset ?? 0) + params.archiveLimit),
      backfilledTotal: backfilled.length,
      basicSummary: [
        `本周收录 ${recentVps.length} 条公开发言，另外补录 ${backfilled.length} 条历史材料。`,
        ...recentVps.slice(0, 3).map(viewpoint => `${viewpoint.leader.nameCn || viewpoint.leader.name} · ${viewpoint.summary}`),
      ].join('\n'),
      aiAvailable: false,
      scopeSummary,
      headline:
        convergenceSignals[0]?.signalTitle ??
        (recentVps.length ? `本期有 ${recentVps.length} 条发言` : '本期关注范围内没有新发言'),
      attitudeShifts: attitudeShifts.slice(0, 4),
      convergenceSignals: convergenceSignals.slice(0, 4),
      watchlistHighlights: recentVps,
      aiExecutiveSummary: null,
    };
  } catch (error) {
    console.error('buildWeeklyDigest failed:', error);
    throw new Error('生成本周公开发言简报失败。', { cause: error });
  }
}

// ============================================================
// Personal Research Thesis Notebooks CRUD
// ============================================================

export async function listUserNotebooks(userUid: string): Promise<ResearchNotebookRecord[]> {
  try {
    await ensureDatabaseSeeded();
    const notebooks = await db
      .select()
      .from(researchNotebooks)
      .where(eq(researchNotebooks.userUid, userUid))
      .orderBy(desc(researchNotebooks.updatedAt));

    if (notebooks.length === 0) return [];

    const notebookIds = notebooks.map((n) => n.id);
    const items = await db
      .select()
      .from(notebookItems)
      .where(inArray(notebookItems.notebookId, notebookIds))
      .orderBy(desc(notebookItems.createdAt));

    const vpIds = Array.from(
      new Set(items.map((i) => i.viewpointId).filter((x): x is string => Boolean(x)))
    );
    const vpMap = new Map<string, ViewpointRecord>();
    if (vpIds.length > 0) {
      const vpRows = await db
        .select({
          vp: atomicViewpoints,
          leader: leaders,
          raw: rawContents,
        })
        .from(atomicViewpoints)
        .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
        .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
        .where(inArray(atomicViewpoints.id, vpIds));
      for (const r of vpRows) {
        vpMap.set(r.vp.id, toViewpointRecord(r));
      }
    }

    const itemsByNotebook = new Map<string, NotebookItemRecord[]>();
    for (const item of items) {
      const arr = itemsByNotebook.get(item.notebookId) ?? [];
      arr.push({
        id: item.id,
        notebookId: item.notebookId,
        itemType: item.itemType as NotebookItemType,
        viewpointId: item.viewpointId,
        title: item.title,
        excerpt: item.excerpt,
        personalNote: item.personalNote,
        metadata: (item.metadata ?? {}) as Record<string, unknown>,
        createdAt: item.createdAt.toISOString(),
        viewpoint: item.viewpointId ? vpMap.get(item.viewpointId) ?? null : null,
      });
      itemsByNotebook.set(item.notebookId, arr);
    }

    return notebooks.map((n) => ({
      id: n.id,
      title: n.title,
      tracking: n.tracking,
      readIds: n.readIds,
      thesisSummary: n.thesisSummary,
      domainTag: n.domainTag as DomainTag,
      createdAt: n.createdAt.toISOString(),
      updatedAt: n.updatedAt.toISOString(),
      items: itemsByNotebook.get(n.id) ?? [],
    }));
  } catch (error) {
    console.error('listUserNotebooks failed:', error);
    throw new Error('加载个人研报本失败。', { cause: error });
  }
}

export async function importGuestWorkspace(userUid: string, deviceId: string, books: Array<{
  id: string; title: string; thesisSummary?: string | null; domainTag?: DomainTag;
  tracking?: ResearchNotebookRecord['tracking']; readIds?: string[];
  items: Array<Pick<NotebookItemRecord, 'id' | 'title' | 'excerpt' | 'itemType'> & Partial<Pick<NotebookItemRecord,'metadata'|'viewpointId'|'personalNote'>>>;
}>, watchlist: {leaderIds: string[]; domains: DomainTag[]}) {
  await ensureDatabaseSeeded();
  await db.transaction(async tx => {
    for (const book of books) {
      const key = JSON.stringify([userUid, deviceId, book.id]);
      const [notebook] = await tx.insert(researchNotebooks).values({
        userUid, guestImportKey:key, title:book.title, domainTag:book.domainTag, thesisSummary:book.thesisSummary,
        tracking:book.tracking, readIds:book.readIds,
      }).onConflictDoUpdate({target:researchNotebooks.guestImportKey, set:{guestImportKey:key}})
        .returning({id:researchNotebooks.id});
      const sourceIds = book.items.flatMap(item => item.viewpointId ? [item.viewpointId] : []);
      const valid = new Set(sourceIds.length ? (await tx.select({id:atomicViewpoints.id}).from(atomicViewpoints)
        .where(inArray(atomicViewpoints.id,sourceIds))).map(v=>v.id) : []);
      for (const item of book.items) {
        await tx.insert(notebookItems).values({
          notebookId:notebook.id, userUid, guestImportKey:JSON.stringify([userUid,deviceId,book.id,item.id]),
          itemType:item.itemType, title:item.title, excerpt:item.excerpt, personalNote:item.personalNote,
          viewpointId:item.viewpointId && valid.has(item.viewpointId) ? item.viewpointId : null, metadata:item.metadata,
        }).onConflictDoNothing({target:notebookItems.guestImportKey});
      }
    }
    await tx.insert(userWatchlists).values({userUid, ...watchlist}).onConflictDoUpdate({
      target:userWatchlists.userUid,
      set:{updatedAt:new Date(), leaderIds:sql`ARRAY(SELECT DISTINCT unnest(${userWatchlists.leaderIds} || excluded.leader_ids))`,
        domains:sql`ARRAY(SELECT DISTINCT unnest(${userWatchlists.domains} || excluded.domains))`},
    });
  });
}

export async function createUserNotebook(
  userUid: string,
  input: { title: string; thesisSummary?: string | null; domainTag?: DomainTag }
): Promise<ResearchNotebookRecord> {
  try {
    await ensureDatabaseSeeded();
    const [created] = await db
      .insert(researchNotebooks)
      .values({
        userUid,
        title: input.title.trim(),
        thesisSummary: input.thesisSummary?.trim() || null,
        domainTag: input.domainTag ?? 'AI与世界模型',
      })
      .returning();

    return {
      id: created.id,
      title: created.title,
      thesisSummary: created.thesisSummary,
      domainTag: created.domainTag as DomainTag,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
      items: [],
    };
  } catch (error) {
    console.error('createUserNotebook failed:', error);
    throw new Error('创建研报本失败。', { cause: error });
  }
}

export async function updateUserNotebook(
  userUid: string,
  notebookId: string,
  patch: { title?: string; thesisSummary?: string | null; domainTag?: DomainTag; tracking?: ResearchNotebookRecord['tracking']; markReadId?: string }
): Promise<boolean> {
  try {
    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (patch.title !== undefined) updateData.title = patch.title.trim();
    if (patch.thesisSummary !== undefined)
      updateData.thesisSummary = patch.thesisSummary?.trim() || null;
    if (patch.domainTag !== undefined) updateData.domainTag = patch.domainTag;
    if (patch.tracking !== undefined) updateData.tracking = patch.tracking;
    if (patch.markReadId) updateData.readIds = sql`array_append(array_remove(${researchNotebooks.readIds}, ${patch.markReadId}::text), ${patch.markReadId}::text)`;

    const updated = await db
      .update(researchNotebooks)
      .set(updateData)
      .where(and(eq(researchNotebooks.id, notebookId), eq(researchNotebooks.userUid, userUid)))
      .returning({ id: researchNotebooks.id });
    return updated.length > 0;
  } catch (error) {
    console.error('updateUserNotebook failed:', error);
    throw new Error('更新研报本失败。', { cause: error });
  }
}

export async function deleteUserNotebook(userUid: string, notebookId: string): Promise<boolean> {
  try {
    const deleted = await db
      .delete(researchNotebooks)
      .where(and(eq(researchNotebooks.id, notebookId), eq(researchNotebooks.userUid, userUid)))
      .returning({ id: researchNotebooks.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('deleteUserNotebook failed:', error);
    throw new Error('删除研报本失败。', { cause: error });
  }
}

export async function addNotebookItem(
  userUid: string,
  notebookId: string,
  input: {
    itemType: NotebookItemType;
    viewpointId?: string | null;
    title: string;
    excerpt: string;
    personalNote?: string | null;
    metadata?: Record<string, unknown>;
  }
): Promise<NotebookItemRecord | null> {
  try {
    const [nb] = await db
      .select({ id: researchNotebooks.id })
      .from(researchNotebooks)
      .where(and(eq(researchNotebooks.id, notebookId), eq(researchNotebooks.userUid, userUid)))
      .limit(1);
    if (!nb) return null;

    const [inserted] = await db
      .insert(notebookItems)
      .values({
        notebookId,
        userUid,
        itemType: input.itemType,
        viewpointId: input.viewpointId ?? null,
        title: input.title.trim(),
        excerpt: input.excerpt.trim(),
        personalNote: input.personalNote?.trim() || null,
        metadata: input.metadata ?? {},
      })
      .returning();

    await db
      .update(researchNotebooks)
      .set({ updatedAt: new Date() })
      .where(eq(researchNotebooks.id, notebookId));

    let viewpoint: ViewpointRecord | null = null;
    if (inserted.viewpointId) {
      const vpRows = await db
        .select({
          vp: atomicViewpoints,
          leader: leaders,
          raw: rawContents,
        })
        .from(atomicViewpoints)
        .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
        .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
        .where(eq(atomicViewpoints.id, inserted.viewpointId))
        .limit(1);
      if (vpRows[0]) viewpoint = toViewpointRecord(vpRows[0]);
    }

    return {
      id: inserted.id,
      notebookId: inserted.notebookId,
      itemType: inserted.itemType as NotebookItemType,
      viewpointId: inserted.viewpointId,
      title: inserted.title,
      excerpt: inserted.excerpt,
      personalNote: inserted.personalNote,
      metadata: (inserted.metadata ?? {}) as Record<string, unknown>,
      createdAt: inserted.createdAt.toISOString(),
      viewpoint,
    };
  } catch (error) {
    console.error('addNotebookItem failed:', error);
    throw new Error('收藏条目到研报本失败。', { cause: error });
  }
}

export async function updateNotebookItemNote(
  userUid: string,
  itemId: string,
  personalNote: string | null
): Promise<boolean> {
  try {
    const updated = await db
      .update(notebookItems)
      .set({ personalNote: personalNote?.trim() || null })
      .where(and(eq(notebookItems.id, itemId), eq(notebookItems.userUid, userUid)))
      .returning({ id: notebookItems.id });
    return updated.length > 0;
  } catch (error) {
    console.error('updateNotebookItemNote failed:', error);
    throw new Error('更新笔记失败。', { cause: error });
  }
}

export async function deleteNotebookItem(userUid: string, itemId: string): Promise<boolean> {
  try {
    const deleted = await db
      .delete(notebookItems)
      .where(and(eq(notebookItems.id, itemId), eq(notebookItems.userUid, userUid)))
      .returning({ id: notebookItems.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('deleteNotebookItem failed:', error);
    throw new Error('移除研报条目失败。', { cause: error });
  }
}

// ============================================================
// Paper-to-Product Bridge Queries
// ============================================================

export async function listPaperProductBridges(filters?: {
  domainTag?: string | null;
  stage?: string | null;
}): Promise<PaperProductBridgeRecord[]> {
  try {
    await ensureDatabaseSeeded();
    const conditions = [];
    if (filters?.domainTag && filters.domainTag !== 'all') {
      conditions.push(eq(paperProductBridges.domainTag, filters.domainTag));
    }
    if (filters?.stage && filters.stage !== 'all') {
      conditions.push(eq(paperProductBridges.stage, filters.stage));
    }

    const rows = await db
      .select()
      .from(paperProductBridges)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(paperProductBridges.estimatedLagMonths));

    if (rows.length === 0) return [];

    const neededVpIds = new Set<string>();
    for (const r of rows) {
      neededVpIds.add(r.paperViewpointId);
      for (const id of r.industryViewpointIds ?? []) {
        neededVpIds.add(id);
      }
    }

    const vpRows = await db
      .select({
        vp: atomicViewpoints,
        leader: leaders,
        raw: rawContents,
      })
      .from(atomicViewpoints)
      .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
      .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
      .where(inArray(atomicViewpoints.id, Array.from(neededVpIds)));

    const vpById = new Map(vpRows.map((r) => [r.vp.id, toViewpointRecord(r)]));

    return rows
      .map((r) => {
        const paperVp = vpById.get(r.paperViewpointId);
        if (!paperVp) return null;
        const industryVps = (r.industryViewpointIds ?? [])
          .map((id) => vpById.get(id))
          .filter((x): x is ViewpointRecord => Boolean(x));

        return {
          id: r.id,
          themeTitle: r.themeTitle,
          domainTag: r.domainTag as DomainTag,
          stage: r.stage as BridgeStage,
          estimatedLagMonths: r.estimatedLagMonths,
          translationMechanism: r.translationMechanism,
          commercialSignal: r.commercialSignal,
          paperViewpoint: paperVp,
          industryViewpoints: industryVps,
        };
      })
      .filter((x): x is PaperProductBridgeRecord => x !== null);
  } catch (error) {
    console.error('listPaperProductBridges failed:', error);
    throw new Error('加载科研→产业联动追踪失败。', { cause: error });
  }
}
