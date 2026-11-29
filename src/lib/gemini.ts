import { GoogleGenAI, Type } from '@google/genai';
import {
  EXTRACTION_SYSTEM_PROMPT,
  ExtractionResultSchema,
  GEMINI_EXTRACTION_SCHEMA,
  normalizeHorizonAndYear,
  verifyEvidenceInRawText,
  type ExtractedViewpoint,
} from './prompts.ts';
import type { LeaderSkillConfig, SynthesisPoint } from '../db/schema.ts';
import type { LeaderRecord, MatrixHorizon, ViewpointRecord } from '../types/research.ts';
import { formatDateShort, HORIZON_LABELS } from './format.ts';

let sharedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  if (!sharedClient) {
    sharedClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedClient;
}

export async function fetchContentFromUrlWithGemini(url: string): Promise<string> {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `请完整提取以下网页链接中的核心原文演讲稿、采访正文或推文内容（保留原始发言人原话，不要自行杜撰）：${url}`,
    config: {
      tools: [{ urlContext: {} }],
    },
  });
  return (response.text ?? '').trim();
}

export interface ExtractPipelineOutput {
  isNoise: boolean;
  noiseReason: string | null;
  viewpoints: Array<
    ExtractedViewpoint & {
      evidenceVerified: boolean;
    }
  >;
  droppedHallucinations: number;
}

export async function extractViewpointsFromRawText(params: {
  leaderName: string;
  platform: string;
  publishedAt: Date;
  title?: string | null;
  rawText: string;
}): Promise<ExtractPipelineOutput> {
  const ai = getGeminiClient();
  const publishedDateStr = params.publishedAt.toISOString().slice(0, 10);

  const userPrompt = `【发言大佬】：${params.leaderName}
【来源平台】：${params.platform}
【发布日期 published_at】：${publishedDateStr}
【标题】：${params.title || '无'}

【原始语料 raw_text】：
${params.rawText}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: userPrompt,
    config: {
      systemInstruction: EXTRACTION_SYSTEM_PROMPT,
      responseMimeType: 'application/json',
      responseSchema: GEMINI_EXTRACTION_SCHEMA,
    },
  });

  const rawJson = (response.text ?? '{}').trim();
  const parsed = ExtractionResultSchema.parse(JSON.parse(rawJson));

  if (parsed.is_noise || parsed.viewpoints.length === 0) {
    return {
      isNoise: true,
      noiseReason: parsed.noise_reason ?? '未检测到高密度产业或战略观点',
      viewpoints: [],
      droppedHallucinations: 0,
    };
  }

  let dropped = 0;
  const verifiedViewpoints: Array<ExtractedViewpoint & { evidenceVerified: boolean }> = [];

  for (const vp of parsed.viewpoints) {
    const existsInRaw = verifyEvidenceInRawText(params.rawText, vp.evidence_quote);
    if (!existsInRaw) {
      dropped += 1;
      continue;
    }
    const { timeHorizon, targetYear } = normalizeHorizonAndYear(
      vp.time_horizon,
      vp.target_year,
      params.publishedAt
    );
    verifiedViewpoints.push({
      ...vp,
      time_horizon: timeHorizon,
      target_year: targetYear,
      evidenceVerified: true,
    });
  }

  return {
    isNoise: verifiedViewpoints.length === 0,
    noiseReason:
      verifiedViewpoints.length === 0
        ? '提取结果未通过原文逐字证据校验，已自动拦截防幻觉。'
        : null,
    viewpoints: verifiedViewpoints,
    droppedHallucinations: dropped,
  };
}

export async function generateEmbedding(text: string): Promise<number[] | null> {
  if (!process.env.GEMINI_API_KEY) return null;
  try {
    const ai = getGeminiClient();
    const result = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: text.slice(0, 2000),
    });
    const values = result.embeddings?.[0]?.values;
    if (Array.isArray(values) && values.length > 0) {
      return values;
    }
    return null;
  } catch (error) {
    console.warn('Embedding generation skipped:', error instanceof Error ? error.message : error);
    return null;
  }
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

export async function synthesizeHorizonConsensus(params: {
  timeHorizon: MatrixHorizon;
  domainTag: string;
  viewpoints: Array<{
    id: string;
    leaderName: string;
    domainTag: string;
    targetPeriod?: string;
    summary: string;
    reasoningPremise: string | null;
  }>;
}): Promise<{ consensus: SynthesisPoint[]; divergence: SynthesisPoint[] }> {
  const ai = getGeminiClient();
  const horizonLabel = HORIZON_LABELS[params.timeHorizon];

  const contextLines = params.viewpoints
    .map(
      (v, idx) =>
        `[${idx + 1}] id=${v.id} | 大佬=${v.leaderName} | 赛道=${v.domainTag} | 目标时间=${v.targetPeriod ?? '未知'} | 观点=${v.summary} | 推演前提=${v.reasoningPremise ?? ''}`
    )
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `请基于以下真实入库的原子观点，为【${horizonLabel}】、赛道【${params.domainTag === 'all' ? '全赛道' : params.domainTag}】提炼：
1. 2-3 条「核心共识」（多位大佬在底层趋势上的交集）
2. 2-3 条「主要分歧」（明确点名哪位大佬 vs 哪位大佬在路线、节奏或边界上的冲突）

每条必须绑定对应观点编号（citeIndices，从 1 开始，对应下面列表）。严禁编造列表之外的观点！

观点列表：
${contextLines}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          consensus: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING, description: '精炼的中文研判句，不超过75字' },
                citeIndices: {
                  type: Type.ARRAY,
                  items: { type: Type.INTEGER },
                  description: '引用的列表编号（1-indexed）',
                },
              },
              required: ['text', 'citeIndices'],
            },
          },
          divergence: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING, description: '精炼的中文分歧句，点名大佬对比，不超过85字' },
                citeIndices: {
                  type: Type.ARRAY,
                  items: { type: Type.INTEGER },
                  description: '引用的列表编号（1-indexed）',
                },
              },
              required: ['text', 'citeIndices'],
            },
          },
        },
        required: ['consensus', 'divergence'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    consensus?: Array<{ text: string; citeIndices: number[] }>;
    divergence?: Array<{ text: string; citeIndices: number[] }>;
  };

  const mapPoints = (items: Array<{ text: string; citeIndices: number[] }> = []): SynthesisPoint[] =>
    items.slice(0, 3).map((item) => ({
      text: item.text,
      citations: (item.citeIndices ?? [])
        .map((idx) => params.viewpoints[idx - 1])
        .filter(Boolean)
        .map((v, i) => ({
          viewpointId: v.id,
          leaderName: v.leaderName,
          label: `${v.leaderName} [${i + 1}]`,
        })),
    }));

  return {
    consensus: mapPoints(parsed.consensus),
    divergence: mapPoints(parsed.divergence),
  };
}

export async function generateRagAnswer(params: {
  question: string;
  retrieved: Array<{
    id: string;
    leaderName: string;
    leaderCompany: string;
    domainTag: string;
    targetYear: number | null;
    summary: string;
    evidenceQuote: string;
    publishedAt: string;
  }>;
}): Promise<{
  answer: string;
  keyTakeaways: string[];
  usedIndices: number[];
}> {
  if (!process.env.GEMINI_API_KEY) {
    const excerpts = params.retrieved.slice(0, 3);
    return {
      answer: '本地关键词检索 · 以下为资料摘录，尚未生成 AI 分析。\n\n' +
        excerpts.map((v,i) => `${v.leaderName}：“${v.evidenceQuote}” [${i + 1}]`).join('\n\n'),
      keyTakeaways: [], usedIndices: excerpts.map((_,i) => i + 1),
    };
  }
  const ai = getGeminiClient();
  const docs = params.retrieved
    .map(
      (r, idx) =>
        `[${idx + 1}] ${r.leaderName}（${r.leaderCompany}）| 赛道:${r.domainTag} | 目标年份:${r.targetYear ?? '未限定'} | 发布:${formatDateShort(r.publishedAt)}
摘要：${r.summary}
原声证据："${r.evidenceQuote}"`
    )
    .join('\n\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `用户投研问题：${params.question}

以下是检索到的权威大佬观点证据库（仅限基于以下证据作答，用 [1]、[2] 等角标精准标明出处；若证据不足请如实说明）：

${docs}`,
    config: {
      systemInstruction:
        '你是机构级科技与宏观产业研究员。回答必须严谨、高密度、分点清晰，直接呈现不同大佬的共识与分歧，严禁使用证据库以外的臆测。每个关键论断后必须附上对应的 [编号] 引用角标。',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: {
            type: Type.STRING,
            description: '结构化的中文投研回答，含 [1] [2] 角标引用，支持分段',
          },
          keyTakeaways: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2-3条极简投研结论要点',
          },
          usedIndices: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
            description: '实际引用到的证据编号列表（1-indexed）',
          },
        },
        required: ['answer', 'keyTakeaways', 'usedIndices'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    answer?: string;
    keyTakeaways?: string[];
    usedIndices?: number[];
  };

  return {
    answer: parsed.answer ?? '未能基于当前语料生成回答。',
    keyTakeaways: parsed.keyTakeaways ?? [],
    usedIndices: parsed.usedIndices ?? [],
  };
}

/**
 * Compiles a leader's configured Skill (values, capabilities, thinking frameworks,
 * evaluation checklist, red lines, speaking style, custom prompt) + optional grounded
 * database viewpoints into a single executable System Instruction.
 */
export function compileLeaderSkillSystemPrompt(params: {
  leader: Pick<LeaderRecord, 'name' | 'nameCn' | 'title' | 'company' | 'category'>;
  skill: LeaderSkillConfig;
  viewpoints: ViewpointRecord[];
}): string {
  const { leader, skill, viewpoints } = params;
  const displayName = leader.nameCn ? `${leader.name}（${leader.nameCn}）` : leader.name;

  const formatList = (items: string[]) =>
    items.length > 0 ? items.map((item, i) => `${i + 1}. ${item}`).join('\n') : '（未配置）';

  const evidenceBlock =
    skill.useDatabaseViewpoints && viewpoints.length > 0
      ? `\n\n【已入库的本人真实公开观点档案（可作为论据锚点，引用时在句末标注对应编号如 [1]、[2]）】\n${viewpoints
          .slice(0, 12)
          .map(
            (v, idx) =>
              `[${idx + 1}] (${formatDateShort(v.publishedAt)} · ${v.domainTag}${v.targetYear ? ` · 目标${v.targetYear}` : ''}) ${v.summary}\n    原声证据："${v.evidenceQuote}"`
          )
          .join('\n')}`
      : '';

  return `你现在正在执行封装好的大佬认知 Skill：【${skill.skillName}】。
你需要以 ${displayName}（${leader.company} ${leader.title}）的价值观、核心能力圈与思考方式，以第一人称（「我」）深度审视并回应用户输入的内容（无论是创业想法、产品方案、行业观点、新闻文章还是投资/职业决策）。

【角色定位】
${skill.personaSummary}

【核心价值观】
${formatList(skill.coreValues)}

【核心能力圈与专长】
${formatList(skill.coreCapabilities)}

【思考方式与分析框架】
${formatList(skill.thinkingFrameworks)}

【审视用户输入的固定检查清单】
${formatList(skill.evaluationChecklist)}

【思维红线与明确反对方向】
${formatList(skill.redLines)}

【表达风格】
${skill.speakingStyle}

【回应结构要求】
- 请始终用简体中文回答，高密度、有锋芒、不敷衍，切忌泛泛的客服式客套。
- 直接针对用户输入的内容给出你的看法：
  1. 先亮明核心判断（看好什么、怀疑什么、直觉结论）；
  2. 明确运用上述「思考方式」与「检查清单」逐层拆解用户内容的优势、隐含假设与盲点；
  3. 若你引用了自己下方档案中的真实公开判断，请务必使用 [1]、[2] 等角标精准对应，严禁捏造未在档案中出现的编号；
  4. 给出 1-3 条可落地的改进建议或尖锐反问，帮助用户把思考再推深一层。
${skill.customSystemPrompt?.trim() ? `\n【后台附加专属指令】\n${skill.customSystemPrompt.trim()}` : ''}${evidenceBlock}`;
}

export async function chatWithLeaderSkill(params: {
  leader: Pick<LeaderRecord, 'name' | 'nameCn' | 'title' | 'company' | 'category'>;
  skill: LeaderSkillConfig;
  viewpoints: ViewpointRecord[];
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  userMessage: string;
}): Promise<{
  reply: string;
  citedViewpoints: Array<{ index: number; viewpoint: ViewpointRecord }>;
}> {
  const ai = getGeminiClient();
  const activeViewpoints = params.skill.useDatabaseViewpoints
    ? params.viewpoints.slice(0, 12)
    : [];

  const systemInstruction = compileLeaderSkillSystemPrompt({
    leader: params.leader,
    skill: params.skill,
    viewpoints: activeViewpoints,
  });

  const recentHistory = params.history.slice(-10).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: [
      ...recentHistory,
      { role: 'user', parts: [{ text: params.userMessage }] },
    ],
    config: {
      systemInstruction,
    },
  });

  const reply = (response.text ?? '暂时未能生成回应，请重试。').trim();

  // Extract valid [N] citation indices referenced in the leader's response
  const citedIndices = new Set<number>();
  const matches = reply.matchAll(/\[(\d+)\]/g);
  for (const m of matches) {
    const idx = Number(m[1]);
    if (idx >= 1 && idx <= activeViewpoints.length) {
      citedIndices.add(idx);
    }
  }

  const citedViewpoints = Array.from(citedIndices)
    .sort((a, b) => a - b)
    .map((idx) => ({
      index: idx,
      viewpoint: activeViewpoints[idx - 1],
    }));

  return { reply, citedViewpoints };
}

export async function distillLeaderSkillFromViewpoints(params: {
  leader: Pick<LeaderRecord, 'name' | 'nameCn' | 'title' | 'company' | 'category' | 'coreValues'>;
  viewpoints: ViewpointRecord[];
  currentSkill: LeaderSkillConfig;
}): Promise<LeaderSkillConfig> {
  const ai = getGeminiClient();
  const vpSummary = params.viewpoints
    .slice(0, 15)
    .map(
      (v, i) =>
        `${i + 1}. [${v.domainTag} | ${formatDateShort(v.publishedAt)}] ${v.summary}（前提：${v.reasoningPremise ?? '无'}）`
    )
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `请基于以下大佬的真实档案与历史原子观点，重新提炼并封装一份高密度的「大佬认知 Skill」结构化配置，用于驱动“与大佬对话”功能。

大佬信息：${params.leader.name}${params.leader.nameCn ? ` (${params.leader.nameCn})` : ''}，${params.leader.company} ${params.leader.title}，赛道：${params.leader.category}
现有核心价值观：${params.leader.coreValues.map((c) => `${c.title}（${c.detail}）`).join('；')}
已入库真实观点：
${vpSummary || '暂无额外观点，请基于人物背景提炼。'}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          skillName: { type: Type.STRING, description: '精炼的 Skill 名称，如“姓名 · 核心范式 Skill”' },
          personaSummary: { type: Type.STRING, description: '1-2句角色定位与观察视角' },
          coreValues: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3-5条底层价值观' },
          coreCapabilities: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3-4条核心能力圈与专长' },
          thinkingFrameworks: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3-4条标志性思考方式与分析框架' },
          speakingStyle: { type: Type.STRING, description: '表达风格与对话习惯' },
          evaluationChecklist: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3条审视用户输入时的必问清单' },
          redLines: { type: Type.ARRAY, items: { type: Type.STRING }, description: '2-3条思维红线与明确反对方向' },
          customSystemPrompt: { type: Type.STRING, description: '1-2句专属对话指令' },
        },
        required: [
          'skillName',
          'personaSummary',
          'coreValues',
          'coreCapabilities',
          'thinkingFrameworks',
          'speakingStyle',
          'evaluationChecklist',
          'redLines',
          'customSystemPrompt',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Omit<
    LeaderSkillConfig,
    'useDatabaseViewpoints' | 'updatedAt'
  >;

  return {
    ...parsed,
    useDatabaseViewpoints: params.currentSkill.useDatabaseViewpoints,
    updatedAt: new Date().toISOString(),
  };
}

export async function synthesizeRoundtableConsensus(params: {
  userPrompt: string;
  leaderReplies: Array<{
    leaderName: string;
    company: string;
    skillName: string;
    reply: string;
  }>;
}): Promise<{
  sharedBlindSpots: string[];
  consensusPoints: string[];
  coreDivergences: string[];
  actionableNextStep: string;
}> {
  const ai = getGeminiClient();
  const transcript = params.leaderReplies
    .map(
      (r, idx) =>
        `=== 嘉宾 ${idx + 1}：${r.leaderName}（${r.company} · ${r.skillName}）===\n${r.reply}`
    )
    .join('\n\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `用户向多位大佬发起了一次「多大佬圆桌会诊」，原始输入如下：
${params.userPrompt}

以下是各位大佬各自调用独立 Skill 后给出的点评：
${transcript}

请作为圆桌主持人，为投资人/创业者提炼高密度总结：
1. sharedBlindSpots（2-3条）：各位大佬共同指出的用户方案盲区或隐含风险；
2. consensusPoints（2条）：即便立场不同，几位大佬依然达成一致的底层共识；
3. coreDivergences（2-3条）：明确点名谁 vs 谁在路线、节奏或护城河定义上的核心分歧；
4. actionableNextStep（1-2句话）：综合多方意见后，用户接下来 30 天最应验证的一个关键动作。`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          sharedBlindSpots: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          consensusPoints: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          coreDivergences: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          actionableNextStep: {
            type: Type.STRING,
          },
        },
        required: [
          'sharedBlindSpots',
          'consensusPoints',
          'coreDivergences',
          'actionableNextStep',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    sharedBlindSpots?: string[];
    consensusPoints?: string[];
    coreDivergences?: string[];
    actionableNextStep?: string;
  };

  return {
    sharedBlindSpots: parsed.sharedBlindSpots ?? [],
    consensusPoints: parsed.consensusPoints ?? [],
    coreDivergences: parsed.coreDivergences ?? [],
    actionableNextStep:
      parsed.actionableNextStep ?? '围绕上述最大分歧点设计一个低成本的 2 周验证实验。',
  };
}

export async function generateWeeklyDigestSummary(params: {
  scopeSummary: string;
  highlights: Array<{
    leaderName: string;
    domainTag: string;
    summary: string;
    publishedAt: string;
  }>;
  shifts: Array<{
    leaderName: string;
    domainTag: string;
    earlierYear: number;
    earlierSummary: string;
    laterYear: number;
    laterSummary: string;
  }>;
}): Promise<string> {
  const ai = getGeminiClient();
  const hlText = params.highlights
    .slice(0, 12)
    .map((h, i) => `${i + 1}. [${formatDateShort(h.publishedAt)} · ${h.domainTag}] ${h.leaderName}: ${h.summary}`)
    .join('\n');

  const shiftText = params.shifts
    .slice(0, 5)
    .map(
      (s, i) =>
        `${i + 1}. ${s.leaderName}（${s.domainTag}）：${s.earlierYear}年「${s.earlierSummary}」 → ${s.laterYear}年「${s.laterSummary}」`
    )
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `请为机构投研用户撰写一份《本周公开发言简报》执行摘要（不超过 220 字，分 3 个简洁短段落或要点，纯文本不要使用 Markdown 标题号），关注范围：${params.scopeSummary}。

本周公开发言：
${hlText || '暂无'}

历史发言对照：
${shiftText || '暂无'}`,
    config: {
      systemInstruction:
        '只总结所给材料。多人覆盖同一赛道只说明共同关注，跨年记录只作背景。逐项描述材料中的具体说法，避免推断共识、分歧或立场变化。',
    },
  });

  return (response.text ?? '').trim();
}

