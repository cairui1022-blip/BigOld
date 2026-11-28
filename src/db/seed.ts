import { eq, isNull } from 'drizzle-orm';
import { db } from './index.ts';
import {
  atomicViewpoints,
  horizonSyntheses,
  leaders,
  rawContents,
  type SynthesisPoint,
} from './schema.ts';
import { SEED_LEADERS, SEED_RAW_CONTENTS, SEED_VIEWPOINTS } from './seedData.ts';
import { buildDefaultLeaderSkill } from './leaderSkillsSeed.ts';

let seedPromise: Promise<void> | null = null;
let seedCompleted = false;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (seedCompleted) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const existing = await db.select({ id: leaders.id }).from(leaders).limit(1);
      if (existing.length > 0) {
        // Backfill skill_config for any existing leaders created before Skill column was added
        const missingSkills = await db
          .select()
          .from(leaders)
          .where(isNull(leaders.skillConfig));
        for (const row of missingSkills) {
          await db
            .update(leaders)
            .set({
              skillConfig: buildDefaultLeaderSkill({
                name: row.name,
                nameCn: row.nameCn,
                title: row.title,
                company: row.company,
                category: row.category,
                coreValues: row.coreValues ?? [],
              }),
            })
            .where(eq(leaders.id, row.id));
        }
        seedCompleted = true;
        return;
      }

      // 1. Batch insert all 16 leaders in a single round-trip
      const insertedLeaders = await db
        .insert(leaders)
        .values(
          SEED_LEADERS.map((l) => ({
            name: l.name,
            nameCn: l.nameCn,
            title: l.title,
            company: l.company,
            category: l.category,
            avatarInitials: l.avatarInitials,
            avatarTone: l.avatarTone,
            xHandle: l.xHandle,
            youtubeKeywords: l.youtubeKeywords,
            coreValues: l.coreValues,
            skillConfig: buildDefaultLeaderSkill(l),
          }))
        )
        .returning({ id: leaders.id, name: leaders.name });

      const leaderIdByKey = new Map<string, string>();
      const leaderNameByKey = new Map<string, string>();
      for (let i = 0; i < SEED_LEADERS.length; i++) {
        const meta = SEED_LEADERS[i];
        const row = insertedLeaders[i];
        if (row) {
          leaderIdByKey.set(meta.key, row.id);
          leaderNameByKey.set(meta.key, row.name);
        }
      }

      // 2. Batch insert all raw contents in a single round-trip
      const rawValues = SEED_RAW_CONTENTS.map((r) => ({
        leaderId: leaderIdByKey.get(r.leaderKey)!,
        platform: r.platform,
        sourceUrl: r.sourceUrl,
        title: r.title,
        rawText: r.rawText,
        publishedAt: new Date(r.publishedAt),
        status: 'processed',
      })).filter((r) => Boolean(r.leaderId));

      const insertedRaws = await db
        .insert(rawContents)
        .values(rawValues)
        .onConflictDoNothing()
        .returning({ id: rawContents.id, sourceUrl: rawContents.sourceUrl });

      const rawIdByUrl = new Map<string, string>();
      for (const r of insertedRaws) {
        rawIdByUrl.set(r.sourceUrl, r.id);
      }
      const rawIdByKey = new Map<string, string>();
      for (const r of SEED_RAW_CONTENTS) {
        const id = rawIdByUrl.get(r.sourceUrl);
        if (id) rawIdByKey.set(r.key, id);
      }

      // 3. Batch insert all atomic viewpoints in a single round-trip
      const validSeedVps = SEED_VIEWPOINTS.filter((v) => leaderIdByKey.has(v.leaderKey));
      const insertedVps = await db
        .insert(atomicViewpoints)
        .values(
          validSeedVps.map((v) => ({
            leaderId: leaderIdByKey.get(v.leaderKey)!,
            rawContentId: rawIdByKey.get(v.rawKey) ?? null,
            summary: v.summary,
            evidenceQuote: v.evidenceQuote,
            evidenceTranslation: v.evidenceTranslation,
            videoTimestampSec: v.videoTimestampSec,
            viewpointType: v.viewpointType,
            domainTag: v.domainTag,
            timeHorizon: v.timeHorizon,
            targetYear: v.targetYear,
            reasoningPremise: v.reasoningPremise,
            publishedAt: new Date(v.publishedAt),
          }))
        )
        .returning({ id: atomicViewpoints.id });

      const insertedViewpoints = validSeedVps.map((v, idx) => ({
        id: insertedVps[idx]?.id ?? '',
        leaderKey: v.leaderKey,
        leaderName: leaderNameByKey.get(v.leaderKey) ?? v.leaderKey,
        domainTag: v.domainTag,
        timeHorizon: v.timeHorizon,
      }));

      const findVp = (leaderKey: string, timeHorizon: string, domainTag?: string) => {
        const match = insertedViewpoints.find(
          (v) =>
            v.id &&
            v.leaderKey === leaderKey &&
            v.timeHorizon === timeHorizon &&
            (!domainTag || v.domainTag === domainTag)
        );
        return match
          ? {
              viewpointId: match.id,
              leaderName: match.leaderName,
              label: match.leaderName,
            }
          : null;
      };

      const compact = <T,>(arr: Array<T | null>): T[] => arr.filter((x): x is T => x !== null);

      const initialSyntheses: Array<{
        timeHorizon: '3y' | '5y' | '10y';
        domainTag: string;
        consensus: SynthesisPoint[];
        divergence: SynthesisPoint[];
      }> = [
        {
          timeHorizon: '3y',
          domainTag: 'all',
          consensus: [
            {
              text: '电力与并网基础设施（而非单一 GPU 供给）已成 2029 年前 AI 扩张的首要硬约束，科技与能源大佬形成高度共识。',
              citations: compact([
                findVp('sam-altman', '3y', '能源'),
                findVp('elon-musk', '3y', '能源'),
                findVp('patrick-pouyanne', '3y', '能源'),
              ]),
            },
            {
              text: '企业软件重心全面从传统 CRUD 界面转向跨库 AI 智能体编排层，工厂物流成为物理 AI 首批放量场景。',
              citations: compact([
                findVp('satya-nadella', '3y', '软件'),
                findVp('jensen-huang', '3y', '具身智能'),
                findVp('brett-adcock', '3y', '具身智能'),
              ]),
            },
          ],
          divergence: [
            {
              text: '软件自主度节奏分歧：Sam Altman 预期 2029 年代理可端到端交付数周工程，而 Andrej Karpathy 强调三年内仍须严密“人类在环”控制。',
              citations: compact([
                findVp('sam-altman', '3y', '软件'),
                findVp('andrej-karpathy', '3y', '软件'),
              ]),
            },
            {
              text: '算力与模型路线分歧：梁文锋押注稀疏架构与开源效率打破纯堆卡逻辑，而李飞飞强调须补齐 3D 空间世界模型短板。',
              citations: compact([
                findVp('liang-wenfeng', '3y', 'AI与世界模型'),
                findVp('fei-fei-li', '3y', 'AI与世界模型'),
              ]),
            },
          ],
        },
        {
          timeHorizon: '5y',
          domainTag: 'all',
          consensus: [
            {
              text: '2031 年前 AI 将深度切入实体经济与硬科学：湿实验自动化、工业/家用具身机器人与“每瓦特 Token 效率”成为主战线。',
              citations: compact([
                findVp('dario-amodei', '5y', '生活'),
                findVp('jensen-huang', '5y', 'AI与世界模型'),
                findVp('satya-nadella', '5y', '就业'),
              ]),
            },
            {
              text: 'AI 底层架构将在五年内走出“纯堆砌静态互联网文本”范式，转向高样本效率推理与物理世界模型。',
              citations: compact([
                findVp('ilya-sutskever', '5y', 'AI与世界模型'),
                findVp('demis-hassabis', '5y', 'AI与世界模型'),
              ]),
            },
          ],
          divergence: [
            {
              text: '能源兑现路径激烈交锋：Sundar Pichai 押注 2030-2031 年小型核电（SMR）供能，但 Amin Nasser 与 Patrick Pouyanné 直指电网许可与基荷现实迫使天然气+碳捕集长期唱主角。',
              citations: compact([
                findVp('sundar-pichai', '5y', '能源'),
                findVp('amin-nasser', '5y', '能源'),
                findVp('patrick-pouyanne', '5y', '能源'),
              ]),
            },
            {
              text: '世界模型范式分歧：Yann LeCun 断言非生成式 JEPA 将淘汰纯 LLM 栈，而 Jensen Huang 与 Mark Zuckerberg 仍看好动态推理代理与现有算力工厂平滑演进。',
              citations: compact([
                findVp('yann-lecun', '5y', 'AI与世界模型'),
                findVp('mark-zuckerberg', '5y', '软件'),
              ]),
            },
          ],
        },
        {
          timeHorizon: '10y',
          domainTag: 'all',
          consensus: [
            {
              text: '十年维度（2036）下，AI 与核聚变/量子计算等深科技合流，有望将医疗、科研与基础物质生产的边际成本推向数量级坍塌。',
              citations: compact([
                findVp('sam-altman', '10y', '生活'),
                findVp('demis-hassabis', '10y', '能源'),
                findVp('sundar-pichai', '10y', 'AI与世界模型'),
              ]),
            },
          ],
          divergence: [
            {
              text: '社会与工程演进预期分化：Elon Musk 预测十年内人形机器人数量超人类劳动人口并迈向全民高收入，而 Andrej Karpathy 提醒完全无人值守的通用软件代理本身就需要整整十年工程攻坚。',
              citations: compact([
                findVp('elon-musk', '10y', '就业'),
                findVp('andrej-karpathy', '10y', '软件'),
              ]),
            },
            {
              text: '交互生态归属分歧：Yann LeCun 坚持十年后开放权重助手将中介全部数字生活，打破闭源大厂的中心化入口控制。',
              citations: compact([
                findVp('yann-lecun', '10y', '生活'),
                findVp('sam-altman', '10y', '生活'),
              ]),
            },
          ],
        },
      ];

      // 4. Batch insert horizon syntheses
      await db.insert(horizonSyntheses).values(initialSyntheses);

      seedCompleted = true;
    } catch (error) {
      seedPromise = null;
      console.error('Database seeding failed:', error);
      throw new Error('Failed to initialize research dataset.', { cause: error });
    }
  })();

  return seedPromise;
}
