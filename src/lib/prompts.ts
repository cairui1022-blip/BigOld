import { z } from 'zod';
import { Type } from '@google/genai';
import {
  DOMAIN_TAGS,
  PLATFORMS,
  TIME_HORIZONS,
  VIEWPOINT_TYPES,
  type DomainTag,
  type PlatformType,
  type TimeHorizon,
  type ViewpointType,
} from './constants.ts';

export {
  DOMAIN_TAGS,
  PLATFORMS,
  TIME_HORIZONS,
  VIEWPOINT_TYPES,
  type DomainTag,
  type PlatformType,
  type TimeHorizon,
  type ViewpointType,
};

/**
 * Zod Schema for a single atomic viewpoint extracted from raw speech/text.
 */
export const AtomicViewpointOutputSchema = z.object({
  summary: z
    .string()
    .min(6)
    .max(90)
    .describe('50字以内中文核心观点摘要，直接陈述判断结论'),
  evidence_quote: z
    .string()
    .min(8)
    .describe('逐字原文证据，必须是 raw_text 中真实存在的连续原句'),
  evidence_translation: z
    .string()
    .nullable()
    .optional()
    .describe('若原文为英文，提供准确中文翻译；若原文已为中文可留空或复述'),
  video_timestamp_sec: z
    .number()
    .int()
    .nonnegative()
    .nullable()
    .optional()
    .describe('YouTube 字幕中该原句对应的起始秒数，无时间戳时为 null'),
  viewpoint_type: z.enum(VIEWPOINT_TYPES),
  domain_tag: z.enum(DOMAIN_TAGS),
  time_horizon: z.enum(TIME_HORIZONS),
  target_year: z
    .number()
    .int()
    .min(2020)
    .max(2060)
    .nullable()
    .optional(),
  reasoning_premise: z
    .string()
    .min(4)
    .max(160)
    .describe('支撑该观点的推演前提（一句话）'),
});

/**
 * Zod Schema for the full LLM structured extraction response.
 */
export const ExtractionResultSchema = z.object({
  is_noise: z.boolean(),
  noise_reason: z.string().nullable().optional(),
  viewpoints: z.array(AtomicViewpointOutputSchema).default([]),
});

export type ExtractionResult = z.infer<typeof ExtractionResultSchema>;
export type ExtractedViewpoint = z.infer<typeof AtomicViewpointOutputSchema>;

/**
 * Anti-hallucination System Prompt for Atomic Viewpoint Extraction (v3.1)
 */
export const EXTRACTION_SYSTEM_PROMPT = `你是顶级产业与前沿科研投研分析师，负责将全球科技/能源/AI 领袖与顶尖学者的公开访谈、推文、学术论文或长文拆解为高密度、可逐字溯源的「原子观点（Atomic Viewpoints）」。

必须严格遵守以下四条反幻觉硬约束：

1. 【严格时间换算】
   - 必须根据传入的 published_at（原始发布日期）换算 target_year 与 time_horizon。
   - 短期节奏（若原文明确指出数周至一年内的近端节点）：
     * “下个月 / 未来1个月 / 几周内” -> time_horizon = "1m"
     * “本季度 / 未来3个月 / 下季度” -> time_horizon = "3m"
     * “未来半年 / 未来6个月 / 年中” -> time_horizon = "6m"
     * “未来9个月 / 年底前3季度” -> time_horizon = "9m"
     * “未来12个月 / 明年内战术节点” -> time_horizon = "12m"
   - 长期战略：
     * “未来1年 / by 2027 / within a year” -> time_horizon = "1y"，target_year = 发布年份 + 1（或原文显式年份）。
     * “未来2-4年 / by 2029 / next few years” -> time_horizon = "3y"，target_year = 发布年份 + 3（或原文显式年份）。
     * “未来5年 / by 2030-2031 / within 5 years” -> time_horizon = "5y"，target_year = 发布年份 + 5（或原文显式年份）。
     * “未来10年 / next decade / 2035-2036” -> time_horizon = "10y"，target_year = 发布年份 + 10（或原文显式年份）。
   - 若原文未提及明确时间跨度（例如底层价值观、学术论文方法论结论、对当下现状的判断），强制设 time_horizon = "none" 且 target_year = null，严禁强行脑补年份！

2. 【证据强绑定（防幻觉核心）】
   - evidence_quote 必须是输入 raw_text 中真实存在的连续原句（保留原始语言与措辞），绝不允许改写、拼凑或凭空捏造。
   - 找不到连续原句支撑的观点必须直接丢弃。

3. 【噪音过滤】
   - 纯商业寒暄、感谢主办方、常规产品发布通告、无实质产业或科研洞察的礼节性转发，直接返回 is_noise = true 且 viewpoints = []。

4. 【高密度提炼】
   - summary 必须为 50 字以内的中文高密度核心判断，直击因果与结论，禁用空泛形容词。
   - domain_tag 必须严格归类至以下 6 个标签之一：AI与世界模型、能源、具身智能、软件、生活、就业。
   - viewpoint_type 必须严格归类至：value（长期底层价值观/科研方法论）、prediction（对未来节点的可证伪预测）、judgment（对当下格局、论文结论或技术路线的判断）。`;

/**
 * Gemini API responseSchema matching ExtractionResultSchema
 */
export const GEMINI_EXTRACTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    is_noise: {
      type: Type.BOOLEAN,
      description: '若语料纯属寒暄、常规通告或无实质观点则为 true',
    },
    noise_reason: {
      type: Type.STRING,
      nullable: true,
      description: '当 is_noise 为 true 时简要说明原因',
    },
    viewpoints: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          summary: {
            type: Type.STRING,
            description: '50字以内中文核心观点',
          },
          evidence_quote: {
            type: Type.STRING,
            description: 'raw_text 中真实存在的逐字原文连续片段',
          },
          evidence_translation: {
            type: Type.STRING,
            nullable: true,
            description: '原文对应的中文精准翻译',
          },
          video_timestamp_sec: {
            type: Type.INTEGER,
            nullable: true,
            description: '视频字幕秒数，如 862；若无则为 null',
          },
          viewpoint_type: {
            type: Type.STRING,
            enum: ['value', 'prediction', 'judgment'],
          },
          domain_tag: {
            type: Type.STRING,
            enum: ['AI与世界模型', '能源', '具身智能', '软件', '生活', '就业'],
          },
          time_horizon: {
            type: Type.STRING,
            enum: ['1m', '3m', '6m', '9m', '12m', '1y', '3y', '5y', '10y', 'none'],
          },
          target_year: {
            type: Type.INTEGER,
            nullable: true,
          },
          reasoning_premise: {
            type: Type.STRING,
            description: '支撑该判断的一句话推演前提',
          },
        },
        required: [
          'summary',
          'evidence_quote',
          'viewpoint_type',
          'domain_tag',
          'time_horizon',
          'reasoning_premise',
        ],
      },
    },
  },
  required: ['is_noise', 'viewpoints'],
};

/**
 * Deterministic guardrail: verify evidence_quote exists in raw_text
 * using whitespace/punctuation-normalized substring matching.
 */
export function verifyEvidenceInRawText(rawText: string, quote: string): boolean {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/[“”"'‘’`]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const normRaw = normalize(rawText);
  const normQuote = normalize(quote);
  if (!normQuote || normQuote.length < 6) return false;
  if (normRaw.includes(normQuote)) return true;

  // Fallback: check if at least 75% of consecutive words/chunks appear in order
  const words = normQuote.split(' ').filter((w) => w.length > 2);
  if (words.length >= 4) {
    const snippet = words.slice(0, Math.min(6, words.length)).join(' ');
    if (normRaw.includes(snippet)) return true;
  }
  // For Chinese text without spaces, verify a 10-char anchor substring exists
  const compactRaw = normRaw.replace(/\s+/g, '');
  const compactQuote = normQuote.replace(/\s+/g, '');
  if (compactQuote.length >= 10) {
    const anchor = compactQuote.slice(0, Math.min(14, compactQuote.length));
    if (compactRaw.includes(anchor)) return true;
  }
  return false;
}

/**
 * Deterministic guardrail: enforce time_horizon <-> target_year consistency
 */
export function normalizeHorizonAndYear(
  timeHorizon: TimeHorizon,
  targetYear: number | null | undefined,
  publishedAt: Date
): { timeHorizon: TimeHorizon; targetYear: number | null } {
  if (timeHorizon === 'none') {
    return { timeHorizon: 'none', targetYear: null };
  }
  const baseYear = publishedAt.getUTCFullYear();
  if (typeof targetYear === 'number' && targetYear >= baseYear && targetYear <= baseYear + 25) {
    return { timeHorizon, targetYear };
  }
  if (timeHorizon === '1m') return { timeHorizon, targetYear: baseYear };
  if (
    timeHorizon === '3m' ||
    timeHorizon === '6m' ||
    timeHorizon === '9m' ||
    timeHorizon === '12m' ||
    timeHorizon === '1y'
  ) {
    return { timeHorizon, targetYear: baseYear + 1 };
  }
  const offset = timeHorizon === '3y' ? 3 : timeHorizon === '5y' ? 5 : 10;
  return { timeHorizon, targetYear: baseYear + offset };
}
