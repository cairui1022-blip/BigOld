import { and, asc, desc, eq, gte, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import {
  atomicViewpoints,
  horizonSyntheses,
  leaderChatMessages,
  leaders,
  notebookItems,
  paperProductBridges,
  rawContents,
  researchNotebooks,
  userWatchlists,
  type CoreValueItem,
  type LeaderSkillConfig,
  type SynthesisPoint,
} from './schema.ts';
import { ensureDatabaseSeeded } from './seed.ts';
import { buildDefaultLeaderSkill } from './leaderSkillsSeed.ts';
import {
  DOMAIN_TAGS,
  type BridgeStage,
  type DomainTag,
  type MatrixHorizon,
  type NotebookItemType,
  type PlatformType,
  type TimeHorizon,
  type VerificationStatus,
  type ViewpointType,
} from '../lib/constants.ts';
import { HORIZON_TARGET_LABELS } from '../lib/format.ts';
import type {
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
    verifiedAt: row.vp.verifiedAt ? row.vp.verifiedAt.toISOString() : null,
    publishedAt: row.vp.publishedAt.toISOString(),
    leader: {
      id: row.leader.id,
      name: row.leader.name,
      nameCn: row.leader.nameCn,
      title: row.leader.title,
      company: row.leader.company,
      avatarInitials: row.leader.avatarInitials,
      avatarTone: row.leader.avatarTone,
      avatarUrl: row.leader.avatarUrl ?? null,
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
      })
      .from(atomicViewpoints);

    const stats = new Map<string, { count: number; latest: Date | null }>();
    for (const v of allVps) {
      const cur = stats.get(v.leaderId) ?? { count: 0, latest: null };
      cur.count += 1;
      if (!cur.latest || v.publishedAt > cur.latest) {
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
        avatarUrl: l.avatarUrl ?? null,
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
      .set({ avatarUrl: avatarUrl?.trim() || null })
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

export async function listViewpoints(filters: {
  days?: number | null;
  domainTag?: string | null;
  leaderIds?: string[];
  viewpointType?: string | null;
  timeHorizon?: string | null;
  timeHorizons?: string[];
  platform?: string | null;
  search?: string | null;
}): Promise<ViewpointRecord[]> {
  try {
    await ensureDatabaseSeeded();

    const conditions = [];
    if (filters.days && filters.days > 0) {
      const now = new Date();
      const cutoff = new Date(now.getTime() - filters.days * 24 * 60 * 60 * 1000);
      conditions.push(gte(atomicViewpoints.publishedAt, cutoff));
    }
    if (filters.domainTag && filters.domainTag !== 'all') {
      conditions.push(eq(atomicViewpoints.domainTag, filters.domainTag));
    }
    if (filters.leaderIds && filters.leaderIds.length > 0) {
      conditions.push(inArray(atomicViewpoints.leaderId, filters.leaderIds));
    }
    if (filters.viewpointType && filters.viewpointType !== 'all') {
      conditions.push(eq(atomicViewpoints.viewpointType, filters.viewpointType));
    }
    if (filters.timeHorizons && filters.timeHorizons.length > 0) {
      conditions.push(inArray(atomicViewpoints.timeHorizon, filters.timeHorizons));
    } else if (filters.timeHorizon && filters.timeHorizon !== 'all') {
      conditions.push(eq(atomicViewpoints.timeHorizon, filters.timeHorizon));
    }
    if (filters.platform && filters.platform !== 'all') {
      conditions.push(eq(rawContents.platform, filters.platform));
    }

    const rows = await db
      .select({
        vp: atomicViewpoints,
        leader: leaders,
        raw: rawContents,
      })
      .from(atomicViewpoints)
      .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
      .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(atomicViewpoints.publishedAt), desc(atomicViewpoints.createdAt));

    let records = rows.map(toViewpointRecord);

    if (filters.search && filters.search.trim().length > 0) {
      const q = filters.search.trim().toLowerCase();
      records = records.filter(
        (r) =>
          r.summary.toLowerCase().includes(q) ||
          r.evidenceQuote.toLowerCase().includes(q) ||
          (r.reasoningPremise ?? '').toLowerCase().includes(q) ||
          r.leader.name.toLowerCase().includes(q) ||
          (r.leader.nameCn ?? '').toLowerCase().includes(q) ||
          r.leader.company.toLowerCase().includes(q) ||
          r.domainTag.toLowerCase().includes(q) ||
          (r.source?.title ?? '').toLowerCase().includes(q)
      );
    }

    return records;
  } catch (error) {
    console.error('listViewpoints failed:', error);
    throw new Error('加载观点流失败，请稍后重试。', { cause: error });
  }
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

    const roadmap = {
      '1m': allViewpoints.filter((v) => v.timeHorizon === '1m'),
      '3m': allViewpoints.filter((v) => v.timeHorizon === '3m'),
      '6m': allViewpoints.filter((v) => v.timeHorizon === '6m'),
      '9m': allViewpoints.filter((v) => v.timeHorizon === '9m'),
      '12m': allViewpoints.filter((v) => v.timeHorizon === '12m' || v.timeHorizon === '1y'),
      '1y': allViewpoints.filter((v) => v.timeHorizon === '1y' || v.timeHorizon === '12m'),
      '3y': allViewpoints.filter((v) => v.timeHorizon === '3y'),
      '5y': allViewpoints.filter((v) => v.timeHorizon === '5y'),
      '10y': allViewpoints.filter((v) => v.timeHorizon === '10y'),
    };

    // Group chronologically ascending by domain -> year for Opinion Evolution Timeline
    const domainYearMap = new Map<string, Map<number, ViewpointRecord[]>>();
    const sortedAsc = [...allViewpoints].sort(
      (a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
    );
    for (const v of sortedAsc) {
      const year = new Date(v.publishedAt).getUTCFullYear();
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
        .sort(([a], [b]) => a - b)
        .map(([year, vps]) => ({ year, viewpoints: vps }));
    }

    const calibratedViewpoints = allViewpoints.filter(
      (v) => v.verificationStatus !== 'pending'
    );
    const trackRecord: TrackRecordSummary = {
      totalCalibrated: calibratedViewpoints.length,
      fulfilled: allViewpoints.filter((v) => v.verificationStatus === 'fulfilled').length,
      partiallyMet: allViewpoints.filter((v) => v.verificationStatus === 'partially_met').length,
      delayed: allViewpoints.filter((v) => v.verificationStatus === 'delayed').length,
      falsified: allViewpoints.filter((v) => v.verificationStatus === 'falsified').length,
      pending: allViewpoints.filter(
        (v) => v.verificationStatus === 'pending' && v.viewpointType === 'prediction'
      ).length,
      calibratedViewpoints,
    };

    return {
      leader: {
        id: leader.id,
        name: leader.name,
        nameCn: leader.nameCn,
        title: leader.title,
        company: leader.company,
        category: leader.category,
        avatarInitials: leader.avatarInitials,
        avatarTone: leader.avatarTone,
        avatarUrl: leader.avatarUrl ?? null,
        xHandle: leader.xHandle,
        youtubeKeywords: leader.youtubeKeywords ?? [],
        coreValues: (leader.coreValues ?? []) as CoreValueItem[],
        skillConfig: leader.skillConfig ?? buildDefaultLeaderSkill(leader),
        viewpointCount: allViewpoints.length,
        latestPublishedAt: allViewpoints[0]?.publishedAt ?? null,
      },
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
    await ensureDatabaseSeeded();
    const allLeaders = await listLeaders();
    // 12m and 1y share the 1-year horizon seamlessly while remaining independently queryable
    const horizonsToFetch: MatrixHorizon[] =
      params.timeHorizon === '12m' || params.timeHorizon === '1y'
        ? ['12m', '1y']
        : [params.timeHorizon];

    const horizonVps = await listViewpoints({
      timeHorizons: horizonsToFetch,
      domainTag: params.domainTag && params.domainTag !== 'all' ? params.domainTag : undefined,
    });

    // If user specified leaderIds, filter to those; otherwise show leaders who have viewpoints in this horizon (default up to 6)
    let activeLeaders: LeaderRecord[];
    if (params.leaderIds && params.leaderIds.length > 0) {
      const idSet = new Set(params.leaderIds);
      activeLeaders = allLeaders.filter((l) => idSet.has(l.id));
    } else {
      const leaderCounts = new Map<string, number>();
      for (const v of horizonVps) {
        leaderCounts.set(v.leaderId, (leaderCounts.get(v.leaderId) ?? 0) + 1);
      }
      activeLeaders = allLeaders
        .filter((l) => (leaderCounts.get(l.id) ?? 0) > 0)
        .sort((a, b) => (leaderCounts.get(b.id) ?? 0) - (leaderCounts.get(a.id) ?? 0))
        .slice(0, 6);
    }

    const activeDomains: DomainTag[] =
      params.domainTag && params.domainTag !== 'all'
        ? [params.domainTag as DomainTag]
        : [...DOMAIN_TAGS];

    const cells: Record<string, Record<string, ViewpointRecord[]>> = {};
    for (const d of activeDomains) {
      cells[d] = {};
      for (const l of activeLeaders) {
        cells[d][l.id] = [];
      }
    }

    for (const v of horizonVps) {
      if (cells[v.domainTag] && cells[v.domainTag][v.leaderId]) {
        cells[v.domainTag][v.leaderId].push(v);
      }
    }

    const synthesisDomain = params.domainTag && params.domainTag !== 'all' ? params.domainTag : 'all';
    const [cached] = await db
      .select()
      .from(horizonSyntheses)
      .where(
        and(
          eq(horizonSyntheses.timeHorizon, params.timeHorizon),
          eq(horizonSyntheses.domainTag, synthesisDomain)
        )
      )
      .orderBy(desc(horizonSyntheses.updatedAt))
      .limit(1);

    const targetLabel = HORIZON_TARGET_LABELS[params.timeHorizon];

    return {
      timeHorizon: params.timeHorizon,
      targetLabel,
      leaders: activeLeaders,
      domains: activeDomains,
      cells,
      synthesis: cached
        ? {
            consensus: cached.consensus as SynthesisPoint[],
            divergence: cached.divergence as SynthesisPoint[],
            updatedAt: cached.updatedAt.toISOString(),
          }
        : {
            consensus: [],
            divergence: [],
            updatedAt: null,
          },
    };
  } catch (error) {
    console.error('getHorizonMatrix failed:', error);
    throw new Error('加载年限对比矩阵失败。', { cause: error });
  }
}

export async function saveHorizonSynthesis(params: {
  timeHorizon: MatrixHorizon;
  domainTag: string;
  consensus: SynthesisPoint[];
  divergence: SynthesisPoint[];
}) {
  try {
    await db
      .delete(horizonSyntheses)
      .where(
        and(
          eq(horizonSyntheses.timeHorizon, params.timeHorizon),
          eq(horizonSyntheses.domainTag, params.domainTag)
        )
      );

    const [inserted] = await db
      .insert(horizonSyntheses)
      .values({
        timeHorizon: params.timeHorizon,
        domainTag: params.domainTag,
        consensus: params.consensus,
        divergence: params.divergence,
        updatedAt: new Date(),
      })
      .returning();

    return inserted;
  } catch (error) {
    console.error('saveHorizonSynthesis failed:', error);
    throw new Error('保存 AI 研判结果失败。', { cause: error });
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
    const updatePayload: Record<string, unknown> = {};
    if (patch.summary !== undefined) updatePayload.summary = patch.summary;
    if (patch.evidenceQuote !== undefined) updatePayload.evidenceQuote = patch.evidenceQuote;
    if (patch.evidenceTranslation !== undefined)
      updatePayload.evidenceTranslation = patch.evidenceTranslation;
    if (patch.videoTimestampSec !== undefined)
      updatePayload.videoTimestampSec = patch.videoTimestampSec;
    if (patch.screenshotUrl !== undefined) updatePayload.screenshotUrl = patch.screenshotUrl;
    if (patch.sourceCitation !== undefined) updatePayload.sourceCitation = patch.sourceCitation;
    if (patch.viewpointType !== undefined) updatePayload.viewpointType = patch.viewpointType;
    if (patch.domainTag !== undefined) updatePayload.domainTag = patch.domainTag;
    if (patch.timeHorizon !== undefined) updatePayload.timeHorizon = patch.timeHorizon;
    if (patch.targetYear !== undefined) updatePayload.targetYear = patch.targetYear;
    if (patch.reasoningPremise !== undefined) updatePayload.reasoningPremise = patch.reasoningPremise;
    if (patch.verificationStatus !== undefined) {
      updatePayload.verificationStatus = patch.verificationStatus;
      updatePayload.verifiedAt = patch.verificationStatus === 'pending' ? null : new Date();
    }
    if (patch.verificationNote !== undefined)
      updatePayload.verificationNote = patch.verificationNote;
    if (patch.verificationEvidenceUrl !== undefined)
      updatePayload.verificationEvidenceUrl = patch.verificationEvidenceUrl;

    let rawContentId: string | null = null;
    if (Object.keys(updatePayload).length > 0) {
      const updated = await db
        .update(atomicViewpoints)
        .set(updatePayload)
        .where(eq(atomicViewpoints.id, id))
        .returning({ id: atomicViewpoints.id, rawContentId: atomicViewpoints.rawContentId });
      if (updated.length === 0) return null;
      rawContentId = updated[0].rawContentId;
    } else {
      const existing = await db
        .select({ id: atomicViewpoints.id, rawContentId: atomicViewpoints.rawContentId })
        .from(atomicViewpoints)
        .where(eq(atomicViewpoints.id, id))
        .limit(1);
      if (existing.length === 0) return null;
      rawContentId = existing[0].rawContentId;
    }

    if (patch.sourceUrl && rawContentId) {
      await db
        .update(rawContents)
        .set({ sourceUrl: patch.sourceUrl.trim() })
        .where(eq(rawContents.id, rawContentId));
    }

    const rows = await db
      .select({
        vp: atomicViewpoints,
        leader: leaders,
        raw: rawContents,
      })
      .from(atomicViewpoints)
      .innerJoin(leaders, eq(atomicViewpoints.leaderId, leaders.id))
      .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id))
      .where(eq(atomicViewpoints.id, id))
      .limit(1);

    return rows[0] ? toViewpointRecord(rows[0]) : null;
  } catch (error) {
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

    const [raw] = await db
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
          rawText: params.rawText,
          title: params.title,
          status: params.status,
          publishedAt: params.publishedAt,
        },
      })
      .returning();

    const insertedIds: string[] = [];
    for (const vp of params.viewpoints) {
      const [inserted] = await db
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
          publishedAt: params.publishedAt,
        })
        .returning({ id: atomicViewpoints.id });
      insertedIds.push(inserted.id);
    }

    if (insertedIds.length === 0) {
      return { rawContentId: raw.id, viewpoints: [] };
    }

    const rows = await db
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
        avatarUrl: row.avatarUrl ?? null,
        xHandle: row.xHandle,
        youtubeKeywords: row.youtubeKeywords ?? [],
        coreValues: (row.coreValues ?? []) as CoreValueItem[],
        skillConfig: skill,
        viewpointCount: viewpoints.length,
        latestPublishedAt: viewpoints[0]?.publishedAt ?? null,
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

    const effectiveVps = scopedVps.length > 0 ? scopedVps : allVps;

    // 1. Detect Cross-Year Leader Attitude Shifts (same leader + same domain across >=2 different years)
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
      const earlierYear = new Date(earliest.publishedAt).getUTCFullYear();
      const laterYear = new Date(latest.publishedAt).getUTCFullYear();
      if (laterYear > earlierYear) {
        attitudeShifts.push({
          leaderId: latest.leaderId,
          leaderName: latest.leader.name,
          domainTag: latest.domainTag,
          earlierYear,
          laterYear,
          earlierSummary: earliest.summary,
          laterSummary: latest.summary,
          shiftAnalysis: `从 ${earlierYear} 年的表态演进至 ${laterYear} 年，核心重心已切向「${latest.summary.slice(0, 32)}…」`,
          viewpointId: latest.id,
        });
      }
    }
    attitudeShifts.sort((a, b) => b.laterYear - a.laterYear);

    // 2. Detect Multi-Leader Convergence Signals in recent viewpoints (domains with >=2 unique leaders recently)
    const recentVps = effectiveVps.slice(0, 36);
    const byDomain = new Map<DomainTag, ViewpointRecord[]>();
    for (const v of recentVps) {
      const arr = byDomain.get(v.domainTag) ?? [];
      arr.push(v);
      byDomain.set(v.domainTag, arr);
    }

    const convergenceSignals: WeeklyDigestResponse['convergenceSignals'] = [];
    for (const [domain, vps] of byDomain.entries()) {
      const uniqueLeaders = Array.from(new Set(vps.map((v) => v.leader.name)));
      if (uniqueLeaders.length >= 2) {
        const paperCount = vps.filter((v) => v.source?.platform === 'paper').length;
        const shortCount = vps.filter((v) =>
          ['1m', '3m', '6m', '9m', '12m', '1y'].includes(v.timeHorizon)
        ).length;
        convergenceSignals.push({
          domainTag: domain,
          signalTitle: `${domain}：${uniqueLeaders.length} 位大佬近期密集发声`,
          detail: `${uniqueLeaders.slice(0, 4).join('、')} 等同步覆盖该赛道${
            paperCount > 0 ? `（含 ${paperCount} 篇前沿论文锚点）` : ''
          }${shortCount > 0 ? `，其中 ${shortCount} 条指向未来 12 个月内的关键节点` : ''}。`,
          leaders: uniqueLeaders.slice(0, 5),
          viewpointIds: vps.slice(0, 4).map((v) => v.id),
        });
      }
    }
    convergenceSignals.sort((a, b) => b.leaders.length - a.leaders.length);

    const scopeParts: string[] = [];
    if (leaderSet) scopeParts.push(`已关注 ${leaderSet.size} 位大佬`);
    if (domainSet) scopeParts.push(`已关注 ${Array.from(domainSet).join(' / ')}`);
    const scopeSummary =
      scopeParts.length > 0 ? scopeParts.join(' · ') : '全库 20 位大佬与 6 大赛道全景';

    return {
      generatedAt: new Date().toISOString(),
      scopeSummary,
      headline:
        convergenceSignals[0]?.signalTitle ??
        '本周核心异动：推理成本坍塌、电力基荷缺口与世界模型商业化共振',
      attitudeShifts: attitudeShifts.slice(0, 4),
      convergenceSignals: convergenceSignals.slice(0, 4),
      watchlistHighlights: effectiveVps.slice(0, 6),
      aiExecutiveSummary: null,
    };
  } catch (error) {
    console.error('buildWeeklyDigest failed:', error);
    throw new Error('生成本周共识偏移简报失败。', { cause: error });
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
  patch: { title?: string; thesisSummary?: string | null; domainTag?: DomainTag }
): Promise<boolean> {
  try {
    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (patch.title !== undefined) updateData.title = patch.title.trim();
    if (patch.thesisSummary !== undefined)
      updateData.thesisSummary = patch.thesisSummary?.trim() || null;
    if (patch.domainTag !== undefined) updateData.domainTag = patch.domainTag;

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
