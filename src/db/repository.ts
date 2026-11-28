import { and, asc, desc, eq, gte, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import {
  atomicViewpoints,
  horizonSyntheses,
  leaderChatMessages,
  leaders,
  rawContents,
  type CoreValueItem,
  type LeaderSkillConfig,
  type SynthesisPoint,
} from './schema.ts';
import { ensureDatabaseSeeded } from './seed.ts';
import { buildDefaultLeaderSkill } from './leaderSkillsSeed.ts';
import { DOMAIN_TAGS, type DomainTag, type PlatformType, type TimeHorizon, type ViewpointType } from '../lib/prompts.ts';
import type {
  HorizonMatrixResponse,
  LeaderChatMessageRecord,
  LeaderProfileResponse,
  LeaderRecord,
  PkComparisonResponse,
  ViewpointRecord,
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
    viewpointType: row.vp.viewpointType as ViewpointType,
    domainTag: row.vp.domainTag as DomainTag,
    timeHorizon: row.vp.timeHorizon as TimeHorizon,
    targetYear: row.vp.targetYear,
    reasoningPremise: row.vp.reasoningPremise,
    publishedAt: row.vp.publishedAt.toISOString(),
    leader: {
      id: row.leader.id,
      name: row.leader.name,
      nameCn: row.leader.nameCn,
      title: row.leader.title,
      company: row.leader.company,
      avatarInitials: row.leader.avatarInitials,
      avatarTone: row.leader.avatarTone,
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
  search?: string | null;
}): Promise<ViewpointRecord[]> {
  try {
    await ensureDatabaseSeeded();

    const conditions = [];
    if (filters.days && filters.days > 0) {
      // Anchor relative to the reference date or now (whichever is latest so 2026 seed data is fresh)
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
    if (filters.timeHorizon && filters.timeHorizon !== 'all') {
      conditions.push(eq(atomicViewpoints.timeHorizon, filters.timeHorizon));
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
          r.domainTag.toLowerCase().includes(q)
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
        xHandle: leader.xHandle,
        youtubeKeywords: leader.youtubeKeywords ?? [],
        coreValues: (leader.coreValues ?? []) as CoreValueItem[],
        skillConfig: leader.skillConfig ?? buildDefaultLeaderSkill(leader),
        viewpointCount: allViewpoints.length,
        latestPublishedAt: allViewpoints[0]?.publishedAt ?? null,
      },
      roadmap,
      evolutionByDomain,
      allViewpoints,
    };
  } catch (error) {
    console.error('getLeaderProfile failed:', error);
    throw new Error('加载大佬主页失败。', { cause: error });
  }
}

export async function getHorizonMatrix(params: {
  timeHorizon: '3y' | '5y' | '10y';
  domainTag?: string;
  leaderIds?: string[];
}): Promise<HorizonMatrixResponse> {
  try {
    await ensureDatabaseSeeded();
    const allLeaders = await listLeaders();
    const horizonVps = await listViewpoints({
      timeHorizon: params.timeHorizon,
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

    const targetYearLabel =
      params.timeHorizon === '3y' ? 2029 : params.timeHorizon === '5y' ? 2031 : 2036;

    return {
      timeHorizon: params.timeHorizon,
      targetYearLabel,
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
  timeHorizon: '3y' | '5y' | '10y';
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
    viewpointType?: ViewpointType;
    domainTag?: DomainTag;
    timeHorizon?: TimeHorizon;
    targetYear?: number | null;
    reasoningPremise?: string | null;
  }
): Promise<ViewpointRecord | null> {
  try {
    await ensureDatabaseSeeded();
    const updatePayload: Record<string, unknown> = {};
    if (patch.summary !== undefined) updatePayload.summary = patch.summary;
    if (patch.evidenceQuote !== undefined) updatePayload.evidenceQuote = patch.evidenceQuote;
    if (patch.evidenceTranslation !== undefined)
      updatePayload.evidenceTranslation = patch.evidenceTranslation;
    if (patch.viewpointType !== undefined) updatePayload.viewpointType = patch.viewpointType;
    if (patch.domainTag !== undefined) updatePayload.domainTag = patch.domainTag;
    if (patch.timeHorizon !== undefined) updatePayload.timeHorizon = patch.timeHorizon;
    if (patch.targetYear !== undefined) updatePayload.targetYear = patch.targetYear;
    if (patch.reasoningPremise !== undefined) updatePayload.reasoningPremise = patch.reasoningPremise;

    const updated = await db
      .update(atomicViewpoints)
      .set(updatePayload)
      .where(eq(atomicViewpoints.id, id))
      .returning({ id: atomicViewpoints.id });

    if (updated.length === 0) return null;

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
