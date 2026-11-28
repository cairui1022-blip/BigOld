import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { optionalAuth, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  clearLeaderChatMessages,
  createLeader,
  deleteLeader,
  deleteViewpoint,
  getHorizonMatrix,
  getLeaderProfile,
  getLeaderWithSkill,
  getPkComparison,
  listLeaderChatMessages,
  listLeaders,
  listViewpoints,
  listViewpointsWithEmbeddings,
  resetLeaderSkill,
  saveHorizonSynthesis,
  saveIngestedContent,
  saveLeaderChatTurn,
  updateLeaderSkill,
  updateViewpoint,
} from './src/db/repository.ts';
import {
  chatWithLeaderSkill,
  compileLeaderSkillSystemPrompt,
  cosineSimilarity,
  distillLeaderSkillFromViewpoints,
  extractViewpointsFromRawText,
  fetchContentFromUrlWithGemini,
  generateEmbedding,
  generateRagAnswer,
  synthesizeHorizonConsensus,
} from './src/lib/gemini.ts';
import {
  DOMAIN_TAGS,
  EXTRACTION_SYSTEM_PROMPT,
  PLATFORMS,
  TIME_HORIZONS,
  VIEWPOINT_TYPES,
} from './src/lib/prompts.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CreateLeaderBodySchema = z.object({
  name: z.string().min(1).max(80),
  nameCn: z.string().max(80).nullable().optional(),
  title: z.string().min(1).max(100),
  company: z.string().min(1).max(100),
  category: z.string().min(1).max(50),
  xHandle: z.string().max(60).nullable().optional(),
  youtubeKeywords: z.array(z.string().max(80)).optional(),
});

const PatchViewpointBodySchema = z.object({
  summary: z.string().min(4).max(120).optional(),
  evidenceQuote: z.string().min(4).max(1200).optional(),
  evidenceTranslation: z.string().max(1200).nullable().optional(),
  viewpointType: z.enum(VIEWPOINT_TYPES).optional(),
  domainTag: z.enum(DOMAIN_TAGS).optional(),
  timeHorizon: z.enum(TIME_HORIZONS).optional(),
  targetYear: z.number().int().min(2020).max(2060).nullable().optional(),
  reasoningPremise: z.string().max(240).nullable().optional(),
});

const ClipperIngestBodySchema = z.object({
  leaderId: z.string().uuid(),
  platform: z.enum(PLATFORMS).default('manual'),
  sourceUrl: z.string().max(500).optional(),
  title: z.string().max(200).optional(),
  publishedAt: z.string().optional(),
  rawText: z.string().max(40000).optional(),
});

const RagQueryBodySchema = z.object({
  question: z.string().min(2).max(500),
  domainTag: z.string().optional(),
  leaderIds: z.array(z.string().uuid()).optional(),
});

const HorizonSynthesisBodySchema = z.object({
  timeHorizon: z.enum(['3y', '5y', '10y']),
  domainTag: z.string().default('all'),
});

const LeaderSkillBodySchema = z.object({
  skillName: z.string().min(2).max(120),
  personaSummary: z.string().min(4).max(600),
  coreValues: z.array(z.string().min(1).max(300)).min(1).max(12),
  coreCapabilities: z.array(z.string().min(1).max(300)).min(1).max(12),
  thinkingFrameworks: z.array(z.string().min(1).max(400)).min(1).max(12),
  speakingStyle: z.string().min(2).max(400),
  evaluationChecklist: z.array(z.string().min(1).max(300)).max(10).default([]),
  redLines: z.array(z.string().min(1).max(300)).max(10).default([]),
  customSystemPrompt: z.string().max(3000).default(''),
  useDatabaseViewpoints: z.boolean().default(true),
});

const LeaderChatBodySchema = z.object({
  leaderId: z.string().uuid(),
  message: z.string().min(1).max(12000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(12000),
      })
    )
    .max(20)
    .default([]),
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Current authenticated user
  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({
      uid: req.user?.uid,
      email: req.user?.email ?? null,
      name: req.user?.name ?? null,
    });
  });

  // Leaders CRUD
  app.get('/api/leaders', optionalAuth, async (_req, res) => {
    try {
      const data = await listLeaders();
      res.json({ leaders: data });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : '加载大佬列表失败',
      });
    }
  });

  app.get('/api/leaders/:id', optionalAuth, async (req, res) => {
    try {
      const profile = await getLeaderProfile(req.params.id);
      if (!profile) {
        return res.status(404).json({ error: '未找到该大佬档案' });
      }
      return res.json(profile);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载大佬主页失败',
      });
    }
  });

  app.post('/api/leaders', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = CreateLeaderBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '大佬信息字段不完整或格式错误' });
      }
      const created = await createLeader(parsed.data);
      return res.status(201).json({ leader: created });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '新增大佬失败',
      });
    }
  });

  app.delete('/api/leaders/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const ok = await deleteLeader(req.params.id);
      if (!ok) return res.status(404).json({ error: '未找到对应大佬' });
      return res.json({ deleted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '删除大佬失败',
      });
    }
  });

  // Pulse Feed & Viewpoints CRUD
  app.get('/api/viewpoints', optionalAuth, async (req, res) => {
    try {
      const daysParam = req.query.days ? Number(req.query.days) : null;
      const leaderIdsParam =
        typeof req.query.leaderIds === 'string' && req.query.leaderIds.trim().length > 0
          ? req.query.leaderIds.split(',').filter(Boolean)
          : undefined;

      const viewpoints = await listViewpoints({
        days: daysParam && !Number.isNaN(daysParam) ? daysParam : null,
        domainTag: typeof req.query.domain === 'string' ? req.query.domain : null,
        leaderIds: leaderIdsParam,
        viewpointType: typeof req.query.type === 'string' ? req.query.type : null,
        timeHorizon: typeof req.query.horizon === 'string' ? req.query.horizon : null,
        search: typeof req.query.q === 'string' ? req.query.q : null,
      });

      res.json({ viewpoints });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : '加载观点流失败',
      });
    }
  });

  app.patch('/api/viewpoints/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = PatchViewpointBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '观点编辑参数校验失败' });
      }
      const updated = await updateViewpoint(req.params.id, parsed.data);
      if (!updated) {
        return res.status(404).json({ error: '未找到该条观点' });
      }
      return res.json({ viewpoint: updated });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '更新观点失败',
      });
    }
  });

  app.delete('/api/viewpoints/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const ok = await deleteViewpoint(req.params.id);
      if (!ok) return res.status(404).json({ error: '未找到该条观点' });
      return res.json({ deleted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '删除观点失败',
      });
    }
  });

  // Horizon Matrix & Live AI Consensus/Divergence Synthesis
  app.get('/api/horizon-matrix', optionalAuth, async (req, res) => {
    try {
      const rawHorizon = typeof req.query.horizon === 'string' ? req.query.horizon : '3y';
      const timeHorizon: '3y' | '5y' | '10y' =
        rawHorizon === '5y' || rawHorizon === '10y' ? rawHorizon : '3y';
      const domainTag = typeof req.query.domain === 'string' ? req.query.domain : 'all';
      const leaderIds =
        typeof req.query.leaderIds === 'string' && req.query.leaderIds.trim().length > 0
          ? req.query.leaderIds.split(',').filter(Boolean)
          : undefined;

      const matrix = await getHorizonMatrix({ timeHorizon, domainTag, leaderIds });
      res.json(matrix);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : '加载年限对比矩阵失败',
      });
    }
  });

  app.post('/api/horizon-synthesis', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = HorizonSynthesisBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '研判参数无效' });
      }
      const { timeHorizon, domainTag } = parsed.data;
      const viewpoints = await listViewpoints({
        timeHorizon,
        domainTag: domainTag === 'all' ? null : domainTag,
      });

      if (viewpoints.length === 0) {
        return res.json({
          consensus: [],
          divergence: [],
          updatedAt: new Date().toISOString(),
        });
      }

      const result = await synthesizeHorizonConsensus({
        timeHorizon,
        domainTag,
        viewpoints: viewpoints.map((v) => ({
          id: v.id,
          leaderName: v.leader.name,
          domainTag: v.domainTag,
          targetYear: v.targetYear,
          summary: v.summary,
          reasoningPremise: v.reasoningPremise,
        })),
      });

      await saveHorizonSynthesis({
        timeHorizon,
        domainTag,
        consensus: result.consensus,
        divergence: result.divergence,
      });

      return res.json({
        consensus: result.consensus,
        divergence: result.divergence,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Horizon synthesis failed:', error);
      return res.status(500).json({
        error:
          error instanceof Error
            ? `AI 研判生成失败：${error.message}`
            : 'AI 研判生成失败，请稍后重试',
      });
    }
  });

  // Dual Leader PK Comparison
  app.get('/api/pk', optionalAuth, async (req, res) => {
    try {
      const leaderA = typeof req.query.leaderA === 'string' ? req.query.leaderA : '';
      const leaderB = typeof req.query.leaderB === 'string' ? req.query.leaderB : '';
      const domain = typeof req.query.domain === 'string' ? req.query.domain : 'all';

      if (!leaderA || !leaderB) {
        return res.status(400).json({ error: '请选择两位大佬进行 PK 对比' });
      }
      const comparison = await getPkComparison({
        leaderAId: leaderA,
        leaderBId: leaderB,
        domainTag: domain,
      });
      if (!comparison) {
        return res.status(404).json({ error: '所选大佬不存在' });
      }
      return res.json(comparison);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载双人对比失败',
      });
    }
  });

  // Cross-Leader Natural Language RAG Search
  app.post('/api/rag/query', optionalAuth, async (req, res) => {
    try {
      const parsed = RagQueryBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请输入至少 2 个字符的投研问题' });
      }
      const { question, domainTag, leaderIds } = parsed.data;
      const allVps = await listViewpointsWithEmbeddings();

      let pool = allVps;
      if (domainTag && domainTag !== 'all') {
        pool = pool.filter((v) => v.domainTag === domainTag);
      }
      if (leaderIds && leaderIds.length > 0) {
        const set = new Set(leaderIds);
        pool = pool.filter((v) => set.has(v.leaderId));
      }

      if (pool.length === 0) {
        return res.json({
          question,
          answer: '当前筛选条件下暂无已入库的大佬观点可供检索，请放宽筛选范围或前往投喂中心录入新语料。',
          keyTakeaways: [],
          citations: [],
        });
      }

      const queryEmbedding = await generateEmbedding(question);

      // Hybrid semantic + lexical relevance scoring
      const tokens = question
        .toLowerCase()
        .replace(/[？?，,。.！!：:]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length >= 2);
      const chineseBigrams: string[] = [];
      const compactQ = question.replace(/\s+/g, '');
      for (let i = 0; i < compactQ.length - 1; i++) {
        chineseBigrams.push(compactQ.slice(i, i + 2).toLowerCase());
      }

      const scored = pool.map((vp) => {
        let score = 0;
        if (queryEmbedding && vp.embedding && vp.embedding.length === queryEmbedding.length) {
          score += cosineSimilarity(queryEmbedding, vp.embedding) * 1.4;
        }
        const hay =
          `${vp.leader.name} ${vp.leader.nameCn ?? ''} ${vp.leader.company} ${vp.domainTag} ${vp.targetYear ?? ''} ${vp.summary} ${vp.evidenceQuote} ${vp.reasoningPremise ?? ''}`.toLowerCase();

        for (const t of tokens) {
          if (hay.includes(t)) score += 0.35;
        }
        for (const bg of chineseBigrams) {
          if (hay.includes(bg)) score += 0.12;
        }
        // Slight recency boost for 2026 viewpoints
        const year = new Date(vp.publishedAt).getUTCFullYear();
        if (year >= 2026) score += 0.08;

        return { vp, score };
      });

      scored.sort((a, b) => b.score - a.score);
      const top = scored.slice(0, 10);

      const ragResult = await generateRagAnswer({
        question,
        retrieved: top.map((t) => ({
          id: t.vp.id,
          leaderName: t.vp.leader.name,
          leaderCompany: t.vp.leader.company,
          domainTag: t.vp.domainTag,
          targetYear: t.vp.targetYear,
          summary: t.vp.summary,
          evidenceQuote: t.vp.evidenceQuote,
          publishedAt: t.vp.publishedAt,
        })),
      });

      const citations = top.map((item, idx) => {
        const { embedding: _emb, ...cleanVp } = item.vp;
        return {
          index: idx + 1,
          score: Number(item.score.toFixed(2)),
          viewpoint: cleanVp,
        };
      });

      return res.json({
        question,
        answer: ragResult.answer,
        keyTakeaways: ragResult.keyTakeaways,
        citations,
      });
    } catch (error) {
      console.error('RAG query failed:', error);
      return res.status(500).json({
        error:
          error instanceof Error ? `跨大佬问答检索失败：${error.message}` : '跨大佬问答检索失败',
      });
    }
  });

  // Manual Clipper & AI Structured Extraction Pipeline (Protected)
  app.post('/api/clipper/ingest', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = ClipperIngestBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '提交参数不完整，请选择大佬并提供正文或链接' });
      }

      const { leaderId, platform, title, publishedAt } = parsed.data;
      let rawText = (parsed.data.rawText ?? '').trim();
      let sourceUrl = (parsed.data.sourceUrl ?? '').trim();

      if (!rawText && !sourceUrl) {
        return res.status(400).json({ error: '请至少粘贴原始正文/字幕，或提供一个可抓取的链接 URL' });
      }

      const allLeaders = await listLeaders();
      const leader = allLeaders.find((l) => l.id === leaderId);
      if (!leader) {
        return res.status(404).json({ error: '所选大佬不存在' });
      }

      if (!rawText && sourceUrl) {
        rawText = await fetchContentFromUrlWithGemini(sourceUrl);
        if (!rawText || rawText.length < 30) {
          return res.status(422).json({
            error: '无法从该链接自动提取有效文本，请直接粘贴原文正文或字幕后重试。',
          });
        }
      }

      if (!sourceUrl) {
        sourceUrl = `manual://clipper/${leader.id.slice(0, 8)}/${Date.now()}`;
      }

      const pubDate = publishedAt ? new Date(publishedAt) : new Date();
      const safePubDate = Number.isNaN(pubDate.getTime()) ? new Date() : pubDate;

      const extraction = await extractViewpointsFromRawText({
        leaderName: leader.name,
        platform,
        publishedAt: safePubDate,
        title: title ?? null,
        rawText,
      });

      const enrichedViewpoints = await Promise.all(
        extraction.viewpoints.map(async (vp) => {
          const emb = await generateEmbedding(
            `${leader.name} ${vp.domain_tag} ${vp.summary} ${vp.evidence_quote}`
          );
          return {
            summary: vp.summary,
            evidenceQuote: vp.evidence_quote,
            evidenceTranslation: vp.evidence_translation ?? null,
            videoTimestampSec: vp.video_timestamp_sec ?? null,
            viewpointType: vp.viewpoint_type,
            domainTag: vp.domain_tag,
            timeHorizon: vp.time_horizon,
            targetYear: vp.target_year ?? null,
            reasoningPremise: vp.reasoning_premise,
            embedding: emb,
          };
        })
      );

      const saved = await saveIngestedContent({
        leaderId: leader.id,
        platform,
        sourceUrl,
        title: title?.trim() || `${leader.name} 手动投喂语料`,
        rawText,
        publishedAt: safePubDate,
        status: extraction.isNoise ? 'noise' : 'processed',
        createdByUid: req.user!.uid,
        viewpoints: enrichedViewpoints,
      });

      return res.status(201).json({
        isNoise: extraction.isNoise,
        noiseReason: extraction.noiseReason,
        droppedHallucinations: extraction.droppedHallucinations,
        rawContentId: saved.rawContentId,
        viewpoints: saved.viewpoints,
      });
    } catch (error) {
      console.error('Clipper ingest failed:', error);
      return res.status(500).json({
        error:
          error instanceof Error ? `AI 拆解入库失败：${error.message}` : 'AI 拆解入库失败',
      });
    }
  });

  // Expose structured extraction prompt specification
  app.get('/api/prompts-spec', (_req, res) => {
    res.json({
      systemPrompt: EXTRACTION_SYSTEM_PROMPT,
      domains: DOMAIN_TAGS,
      viewpointTypes: VIEWPOINT_TYPES,
      timeHorizons: TIME_HORIZONS,
    });
  });

  // Leader Skill Management (Read / Update / Reset / AI Distill)
  app.get('/api/leaders/:id/skill', optionalAuth, async (req, res) => {
    try {
      const data = await getLeaderWithSkill(req.params.id);
      if (!data) {
        return res.status(404).json({ error: '未找到该大佬档案' });
      }
      const compiledPrompt = compileLeaderSkillSystemPrompt({
        leader: data.leader,
        skill: data.skill,
        viewpoints: data.viewpoints,
      });
      return res.json({
        leader: data.leader,
        skill: data.skill,
        viewpointCount: data.viewpoints.length,
        compiledPrompt,
      });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载大佬 Skill 失败',
      });
    }
  });

  app.put('/api/leaders/:id/skill', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = LeaderSkillBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Skill 配置字段不完整，请确保价值观、能力圈与思考方式至少各保留 1 条。' });
      }
      const updated = await updateLeaderSkill(req.params.id, {
        ...parsed.data,
        updatedAt: new Date().toISOString(),
      });
      if (!updated) {
        return res.status(404).json({ error: '未找到对应大佬' });
      }
      const data = await getLeaderWithSkill(req.params.id);
      const compiledPrompt = data
        ? compileLeaderSkillSystemPrompt({
            leader: data.leader,
            skill: updated,
            viewpoints: data.viewpoints,
          })
        : '';
      return res.json({ skill: updated, compiledPrompt });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '保存 Skill 配置失败',
      });
    }
  });

  app.post('/api/leaders/:id/skill/reset', requireAuth, async (req: AuthRequest, res) => {
    try {
      const reset = await resetLeaderSkill(req.params.id);
      if (!reset) {
        return res.status(404).json({ error: '未找到对应大佬' });
      }
      const data = await getLeaderWithSkill(req.params.id);
      const compiledPrompt = data
        ? compileLeaderSkillSystemPrompt({
            leader: data.leader,
            skill: reset,
            viewpoints: data.viewpoints,
          })
        : '';
      return res.json({ skill: reset, compiledPrompt });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '重置 Skill 失败',
      });
    }
  });

  app.post('/api/leaders/:id/skill/distill', requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = await getLeaderWithSkill(req.params.id);
      if (!data) {
        return res.status(404).json({ error: '未找到对应大佬' });
      }
      const distilled = await distillLeaderSkillFromViewpoints({
        leader: data.leader,
        viewpoints: data.viewpoints,
        currentSkill: data.skill,
      });
      const saved = await updateLeaderSkill(req.params.id, distilled);
      const compiledPrompt = compileLeaderSkillSystemPrompt({
        leader: data.leader,
        skill: saved ?? distilled,
        viewpoints: data.viewpoints,
      });
      return res.json({ skill: saved ?? distilled, compiledPrompt });
    } catch (error) {
      console.error('Skill distill failed:', error);
      return res.status(500).json({
        error: error instanceof Error ? `AI 重构 Skill 失败：${error.message}` : 'AI 重构 Skill 失败',
      });
    }
  });

  // Leader Skill Chat Endpoints
  app.get('/api/chat/leader/:leaderId/history', optionalAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.json({ messages: [], persisted: false });
      }
      const messages = await listLeaderChatMessages(req.user.uid, req.params.leaderId);
      return res.json({ messages, persisted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载对话记录失败',
      });
    }
  });

  app.delete('/api/chat/leader/:leaderId/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      await clearLeaderChatMessages(req.user!.uid, req.params.leaderId);
      return res.json({ cleared: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '清空对话历史失败',
      });
    }
  });

  app.post('/api/chat/leader', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = LeaderChatBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请输入想要与大佬探讨的内容' });
      }

      const { leaderId, message, history } = parsed.data;
      const data = await getLeaderWithSkill(leaderId);
      if (!data) {
        return res.status(404).json({ error: '未找到对应大佬' });
      }

      const result = await chatWithLeaderSkill({
        leader: data.leader,
        skill: data.skill,
        viewpoints: data.viewpoints,
        history,
        userMessage: message,
      });

      if (req.user) {
        await saveLeaderChatTurn({
          userUid: req.user.uid,
          leaderId,
          userContent: message,
          assistantContent: result.reply,
          skillName: data.skill.skillName,
          citedViewpointIds: result.citedViewpoints.map((c) => c.viewpoint.id),
        });
      }

      return res.json({
        reply: result.reply,
        skillName: data.skill.skillName,
        skillUpdatedAt: data.skill.updatedAt,
        citations: result.citedViewpoints,
        persisted: Boolean(req.user),
      });
    } catch (error) {
      console.error('Leader Skill chat failed:', error);
      return res.status(500).json({
        error: error instanceof Error ? `与大佬对话失败：${error.message}` : '与大佬对话失败',
      });
    }
  });

  // Frontend Vite middleware (dev) or static dist serving (prod)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
