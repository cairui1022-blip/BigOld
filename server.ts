import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  checkRateLimit,
  constantTimeEquals,
  hashPassword,
  normalizePhoneNumber,
  signSessionToken,
  verifyPassword,
} from './src/lib/authCrypto.ts';
import {
  ADMIN_PASSCODE_SETTING_KEY,
  claimAdminPasscodeHashOnce,
  createPhoneUser,
  findUserByPhone,
  getSystemSetting,
} from './src/db/users.ts';
import {
  addNotebookItem,
  buildWeeklyDigest,
  clearLeaderChatMessages,
  createLeader,
  createUserNotebook,
  deleteLeader,
  deleteNotebookItem,
  deleteUserNotebook,
  deleteViewpoint,
  getHorizonMatrix,
  getLeaderProfile,
  getLeaderWithSkill,
  getPkComparison,
  getUserWatchlist,
  listLeaderChatMessages,
  listLeaders,
  listPaperProductBridges,
  listUserNotebooks,
  listViewpoints,
  listViewpointsWithEmbeddings,
  resetLeaderSkill,
  saveHorizonSynthesis,
  saveIngestedContent,
  saveLeaderChatTurn,
  saveUserWatchlist,
  updateLeaderAvatar,
  updateLeaderSkill,
  updateNotebookItemNote,
  updateUserNotebook,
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
  generateWeeklyDigestSummary,
  synthesizeHorizonConsensus,
  synthesizeRoundtableConsensus,
} from './src/lib/gemini.ts';
import {
  DOMAIN_TAGS,
  EXTRACTION_SYSTEM_PROMPT,
  PLATFORMS,
  TIME_HORIZONS,
  VIEWPOINT_TYPES,
} from './src/lib/prompts.ts';
import {
  MATRIX_HORIZONS,
  NOTEBOOK_ITEM_TYPES,
  VERIFICATION_STATUSES,
  type DomainTag,
  type MatrixHorizon,
} from './src/lib/constants.ts';
import { extractYouTubeVideoId, getYouTubeThumbnailUrl } from './src/lib/format.ts';

const SafeScreenshotUrlSchema = z
  .string()
  .max(1_500_000)
  .refine(
    (val) =>
      val === '' ||
      /^https?:\/\/.+/i.test(val) ||
      /^\/src\/assets\/.+/.test(val) ||
      /^data:image\/(jpeg|jpg|png|webp);base64,[a-zA-Z0-9+/=]+$/i.test(val),
    { message: '截图链接必须为有效的 HTTPS 图片链接或图片文件' }
  )
  .nullable()
  .optional();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CreateLeaderBodySchema = z.object({
  name: z.string().min(1).max(80),
  nameCn: z.string().max(80).nullable().optional(),
  title: z.string().min(1).max(100),
  company: z.string().min(1).max(100),
  category: z.string().min(1).max(50),
  avatarUrl: z.string().max(1000).nullable().optional(),
  xHandle: z.string().max(60).nullable().optional(),
  youtubeKeywords: z.array(z.string().max(80)).optional(),
});

const PatchViewpointBodySchema = z.object({
  summary: z.string().min(4).max(120).optional(),
  evidenceQuote: z.string().min(4).max(2000).optional(),
  evidenceTranslation: z.string().max(2000).nullable().optional(),
  videoTimestampSec: z.number().int().min(0).max(86400).nullable().optional(),
  screenshotUrl: SafeScreenshotUrlSchema,
  sourceCitation: z.string().max(300).nullable().optional(),
  sourceUrl: z.string().url().max(600).optional(),
  viewpointType: z.enum(VIEWPOINT_TYPES).optional(),
  domainTag: z.enum(DOMAIN_TAGS).optional(),
  timeHorizon: z.enum(TIME_HORIZONS).optional(),
  targetYear: z.number().int().min(2020).max(2060).nullable().optional(),
  reasoningPremise: z.string().max(240).nullable().optional(),
  verificationStatus: z.enum(VERIFICATION_STATUSES).optional(),
  verificationNote: z.string().max(600).nullable().optional(),
  verificationEvidenceUrl: z.string().max(800).nullable().optional(),
});

const ClipperIngestBodySchema = z.object({
  leaderId: z.string().uuid(),
  platform: z.enum(PLATFORMS).default('manual'),
  sourceUrl: z.string().max(500).optional(),
  title: z.string().max(200).optional(),
  sourceCitation: z.string().max(300).optional(),
  screenshotUrl: SafeScreenshotUrlSchema,
  publishedAt: z.string().optional(),
  rawText: z.string().max(40000).optional(),
});

const RagQueryBodySchema = z.object({
  question: z.string().min(2).max(500),
  domainTag: z.string().optional(),
  leaderIds: z.array(z.string().uuid()).optional(),
});

const HorizonSynthesisBodySchema = z.object({
  timeHorizon: z.enum(MATRIX_HORIZONS),
  domainTag: z.string().default('all'),
});

const PatchLeaderAvatarSchema = z.object({
  avatarUrl: z.string().max(1000).nullable(),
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

const RoundtableBodySchema = z.object({
  leaderIds: z.array(z.string().uuid()).min(2).max(3),
  message: z.string().min(2).max(12000),
});

const WatchlistBodySchema = z.object({
  leaderIds: z.array(z.string().uuid()).max(30).default([]),
  domains: z.array(z.enum(DOMAIN_TAGS)).max(10).default([]),
});

const CreateNotebookBodySchema = z.object({
  title: z.string().min(1).max(120),
  thesisSummary: z.string().max(1000).nullable().optional(),
  domainTag: z.enum(DOMAIN_TAGS).optional(),
});

const UpdateNotebookBodySchema = z.object({
  title: z.string().min(1).max(120).optional(),
  thesisSummary: z.string().max(1000).nullable().optional(),
  domainTag: z.enum(DOMAIN_TAGS).optional(),
});

const AddNotebookItemBodySchema = z.object({
  itemType: z.enum(NOTEBOOK_ITEM_TYPES),
  viewpointId: z.string().uuid().nullable().optional(),
  title: z.string().min(1).max(200),
  excerpt: z.string().min(1).max(8000),
  personalNote: z.string().max(2000).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const UpdateNotebookItemNoteSchema = z.object({
  personalNote: z.string().max(2000).nullable(),
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // Phone Auth Schemas
  const PhoneRegisterBodySchema = z.object({
    countryCode: z.string().min(1).max(6).default('+86'),
    phone: z.string().min(6).max(20),
    password: z.string().min(8).max(72),
    displayName: z.string().trim().min(1).max(50).optional(),
  });

  const PhoneLoginBodySchema = z.object({
    countryCode: z.string().min(1).max(6).default('+86'),
    phone: z.string().min(6).max(20),
    password: z.string().min(1).max(72),
  });

  const AdminPasscodeBodySchema = z.object({
    passcode: z.string().min(8).max(128),
  });

  const AdminLoginBodySchema = z.object({
    passcode: z.string().min(1).max(128),
  });

  // Phone Registration
  app.post('/api/auth/phone/register', async (req, res) => {
    try {
      const clientKey = `phone-reg:${req.ip || 'unknown'}`;
      if (!checkRateLimit(clientKey, 15, 15 * 60 * 1000)) {
        return res.status(429).json({ error: '请求过于频繁，请稍后再试。' });
      }
      const parsed = PhoneRegisterBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请输入有效的手机号和至少 8 位密码。' });
      }
      const normalized = normalizePhoneNumber(parsed.data.countryCode, parsed.data.phone);
      if (!normalized) {
        return res.status(400).json({ error: '手机号格式无效，请检查区号与号码位数。' });
      }

      const existing = await findUserByPhone(normalized);
      if (existing) {
        return res.status(409).json({ error: '该手机号已注册，请直接登录。' });
      }

      const passwordHash = hashPassword(parsed.data.password);
      const maskedSuffix = normalized.slice(-4);
      const displayName =
        parsed.data.displayName && parsed.data.displayName.length > 0
          ? parsed.data.displayName
          : `用户 ${maskedSuffix}`;

      const created = await createPhoneUser({
        phone: normalized,
        passwordHash,
        displayName,
      });

      const token = signSessionToken({
        uid: created.uid,
        email: created.email ?? null,
        phone: created.phone ?? normalized,
        name: created.displayName ?? displayName,
        role: created.role === 'admin' ? 'admin' : 'user',
        authProvider: 'phone',
      });

      return res.status(201).json({
        token,
        user: {
          uid: created.uid,
          email: created.email ?? null,
          phone: created.phone ?? normalized,
          name: created.displayName ?? displayName,
          role: created.role === 'admin' ? 'admin' : 'user',
          authProvider: 'phone',
        },
      });
    } catch (error) {
      console.error('Phone registration failed:', error);
      return res.status(500).json({ error: '手机号注册失败，请稍后重试。' });
    }
  });

  // Phone Login
  app.post('/api/auth/phone/login', async (req, res) => {
    try {
      const clientKey = `phone-login:${req.ip || 'unknown'}`;
      if (!checkRateLimit(clientKey, 20, 15 * 60 * 1000)) {
        return res.status(429).json({ error: '登录尝试过于频繁，请 15 分钟后再试。' });
      }
      const parsed = PhoneLoginBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请输入手机号与密码。' });
      }
      const normalized = normalizePhoneNumber(parsed.data.countryCode, parsed.data.phone);
      if (!normalized) {
        return res.status(400).json({ error: '手机号或密码错误。' });
      }

      const user = await findUserByPhone(normalized);
      if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
        return res.status(401).json({ error: '手机号或密码错误。' });
      }

      const role = user.role === 'admin' ? 'admin' : 'user';
      const token = signSessionToken({
        uid: user.uid,
        email: user.email ?? null,
        phone: user.phone ?? normalized,
        name: user.displayName ?? normalized,
        role,
        authProvider: 'phone',
      });

      return res.json({
        token,
        user: {
          uid: user.uid,
          email: user.email ?? null,
          phone: user.phone ?? normalized,
          name: user.displayName ?? normalized,
          role,
          authProvider: 'phone',
        },
      });
    } catch (error) {
      console.error('Phone login failed:', error);
      return res.status(500).json({ error: '手机号登录失败，请稍后重试。' });
    }
  });

  // Current authenticated user
  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({
      uid: req.user?.uid,
      email: req.user?.email ?? null,
      phone: req.user?.phone ?? null,
      name: req.user?.name ?? null,
      role: req.user?.role ?? 'user',
      authProvider: req.user?.authProvider ?? 'firebase',
    });
  });

  // Standalone /admin Portal Auth Status, First-Run Claim & Login
  app.get('/api/admin/auth/status', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
      let mode: 'env' | 'claimed' | 'unclaimed' = 'unclaimed';
      if (envPasscode.length > 0) {
        mode = 'env';
      } else {
        const storedHash = await getSystemSetting(ADMIN_PASSCODE_SETTING_KEY);
        mode = storedHash ? 'claimed' : 'unclaimed';
      }
      return res.json({
        mode,
        authenticatedAsAdmin: req.user?.role === 'admin',
        adminUser: req.user?.role === 'admin' ? req.user : null,
      });
    } catch (error) {
      console.error('Admin auth status check failed:', error);
      return res.status(500).json({ error: '无法检查管理端验证状态' });
    }
  });

  app.post('/api/admin/auth/setup', async (req, res) => {
    try {
      const clientKey = `admin-setup:${req.ip || 'unknown'}`;
      if (!checkRateLimit(clientKey, 10, 15 * 60 * 1000)) {
        return res.status(429).json({ error: '请求过于频繁，请稍后再试。' });
      }
      const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
      if (envPasscode.length > 0) {
        return res.status(409).json({ error: '系统已通过环境变量配置管理员口令，请直接登录。' });
      }

      const parsed = AdminPasscodeBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '管理员密码长度至少需要 8 位字符。' });
      }

      const hash = hashPassword(parsed.data.passcode);
      const claimed = await claimAdminPasscodeHashOnce(hash);
      if (!claimed) {
        return res.status(409).json({ error: '管理员密码已被初始化，请直接输入密码登录。' });
      }

      const token = signSessionToken({
        uid: 'admin_console_primary',
        email: null,
        phone: null,
        name: 'Admin Console',
        role: 'admin',
        authProvider: 'admin_passcode',
      });

      return res.status(201).json({
        token,
        user: {
          uid: 'admin_console_primary',
          email: null,
          phone: null,
          name: 'Admin Console',
          role: 'admin',
          authProvider: 'admin_passcode',
        },
      });
    } catch (error) {
      console.error('Admin setup failed:', error);
      return res.status(500).json({ error: '初始化管理员密码失败' });
    }
  });

  app.post('/api/admin/auth/login', async (req, res) => {
    try {
      const clientKey = `admin-login:${req.ip || 'unknown'}`;
      if (!checkRateLimit(clientKey, 15, 15 * 60 * 1000)) {
        return res.status(429).json({ error: '管理员登录尝试过多，请稍后再试。' });
      }
      const parsed = AdminLoginBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请输入管理员密码。' });
      }

      const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
      let ok = false;
      if (envPasscode.length > 0) {
        ok = constantTimeEquals(parsed.data.passcode, envPasscode);
      } else {
        const storedHash = await getSystemSetting(ADMIN_PASSCODE_SETTING_KEY);
        if (!storedHash) {
          return res.status(409).json({ error: '管理员密码尚未初始化，请先设置初始密码。' });
        }
        ok = verifyPassword(parsed.data.passcode, storedHash);
      }

      if (!ok) {
        return res.status(401).json({ error: '管理员密码不正确。' });
      }

      const token = signSessionToken({
        uid: 'admin_console_primary',
        email: null,
        phone: null,
        name: 'Admin Console',
        role: 'admin',
        authProvider: 'admin_passcode',
      });

      return res.json({
        token,
        user: {
          uid: 'admin_console_primary',
          email: null,
          phone: null,
          name: 'Admin Console',
          role: 'admin',
          authProvider: 'admin_passcode',
        },
      });
    } catch (error) {
      console.error('Admin login failed:', error);
      return res.status(500).json({ error: '管理员登录失败' });
    }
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

  app.post('/api/leaders', requireAdmin, async (req: AuthRequest, res) => {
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

  app.patch('/api/leaders/:id/avatar', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const parsed = PatchLeaderAvatarSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '头像地址格式无效' });
      }
      const ok = await updateLeaderAvatar(req.params.id, parsed.data.avatarUrl);
      if (!ok) return res.status(404).json({ error: '未找到对应大佬' });
      return res.json({ updated: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '更新大佬头像失败',
      });
    }
  });

  app.delete('/api/leaders/:id', requireAdmin, async (req: AuthRequest, res) => {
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
        platform: typeof req.query.platform === 'string' ? req.query.platform : null,
        search: typeof req.query.q === 'string' ? req.query.q : null,
      });

      res.json({ viewpoints });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : '加载观点流失败',
      });
    }
  });

  app.patch('/api/viewpoints/:id', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const parsed = PatchViewpointBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '观点编辑参数校验失败' });
      }
      const payload = {
        ...parsed.data,
        screenshotUrl:
          parsed.data.screenshotUrl === '' ? null : parsed.data.screenshotUrl,
      };
      const updated = await updateViewpoint(req.params.id, payload);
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

  app.delete('/api/viewpoints/:id', requireAdmin, async (req: AuthRequest, res) => {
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
      const timeHorizon: MatrixHorizon = (MATRIX_HORIZONS as readonly string[]).includes(rawHorizon)
        ? (rawHorizon as MatrixHorizon)
        : '3y';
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
      const horizonsToFetch =
        timeHorizon === '12m' || timeHorizon === '1y' ? ['12m', '1y'] : [timeHorizon];
      const viewpoints = await listViewpoints({
        timeHorizons: horizonsToFetch,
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

  // Manual Clipper & AI Structured Extraction Pipeline (Admin Only)
  app.post('/api/clipper/ingest', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const parsed = ClipperIngestBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '提交参数不完整，请选择大佬并提供正文或链接' });
      }

      const { leaderId, platform, title, publishedAt, sourceCitation } = parsed.data;
      let rawText = (parsed.data.rawText ?? '').trim();
      let sourceUrl = (parsed.data.sourceUrl ?? '').trim();
      const uploadedScreenshot =
        parsed.data.screenshotUrl && parsed.data.screenshotUrl.trim().length > 0
          ? parsed.data.screenshotUrl.trim()
          : null;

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

      const autoYtId = platform === 'youtube' ? extractYouTubeVideoId(sourceUrl) : null;
      const defaultScreenshotUrl =
        uploadedScreenshot ?? (autoYtId ? getYouTubeThumbnailUrl(autoYtId) : null);
      const resolvedCitation = sourceCitation?.trim() || title?.trim() || null;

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
            screenshotUrl: defaultScreenshotUrl,
            sourceCitation: resolvedCitation,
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

  app.put('/api/leaders/:id/skill', requireAdmin, async (req: AuthRequest, res) => {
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

  app.post('/api/leaders/:id/skill/reset', requireAdmin, async (req: AuthRequest, res) => {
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

  app.post('/api/leaders/:id/skill/distill', requireAdmin, async (req: AuthRequest, res) => {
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

  // Multi-Leader Skill Roundtable
  app.post('/api/chat/roundtable', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = RoundtableBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请勾选 2-3 位大佬并输入要探讨的方案或问题' });
      }
      const uniqueIds = Array.from(new Set(parsed.data.leaderIds)).slice(0, 3);
      if (uniqueIds.length < 2) {
        return res.status(400).json({ error: '请至少选择 2 位不同的大佬开启圆桌会诊' });
      }

      const loaded = await Promise.all(uniqueIds.map((id) => getLeaderWithSkill(id)));
      const validLeaders = loaded.filter((x): x is NonNullable<typeof x> => Boolean(x));
      if (validLeaders.length < 2) {
        return res.status(404).json({ error: '所选大佬档案不完整' });
      }

      const leaderResults = await Promise.all(
        validLeaders.map(async (item) => {
          const chatRes = await chatWithLeaderSkill({
            leader: item.leader,
            skill: item.skill,
            viewpoints: item.viewpoints,
            history: [],
            userMessage: parsed.data.message,
          });
          return {
            leader: {
              id: item.leader.id,
              name: item.leader.name,
              nameCn: item.leader.nameCn,
              company: item.leader.company,
              title: item.leader.title,
              avatarInitials: item.leader.avatarInitials,
              avatarTone: item.leader.avatarTone,
              avatarUrl: item.leader.avatarUrl,
            },
            skillName: item.skill.skillName,
            reply: chatRes.reply,
            citations: chatRes.citedViewpoints,
          };
        })
      );

      const synthesis = await synthesizeRoundtableConsensus({
        userPrompt: parsed.data.message,
        leaderReplies: leaderResults.map((r) => ({
          leaderName: r.leader.name,
          company: r.leader.company,
          skillName: r.skillName,
          reply: r.reply,
        })),
      });

      return res.json({
        prompt: parsed.data.message,
        createdAt: new Date().toISOString(),
        replies: leaderResults,
        synthesis,
      });
    } catch (error) {
      console.error('Roundtable failed:', error);
      return res.status(500).json({
        error: error instanceof Error ? `圆桌会诊生成失败：${error.message}` : '圆桌会诊生成失败',
      });
    }
  });

  // User Watchlist & Weekly Consensus-Shift Digest
  app.get('/api/watchlist', optionalAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.json({ leaderIds: [], domains: [], persisted: false, updatedAt: null });
      }
      const watchlist = await getUserWatchlist(req.user.uid);
      return res.json(watchlist);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载我的关注失败',
      });
    }
  });

  app.put('/api/watchlist', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = WatchlistBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '关注列表格式错误' });
      }
      const saved = await saveUserWatchlist(req.user!.uid, parsed.data);
      return res.json(saved);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '保存我的关注失败',
      });
    }
  });

  app.get('/api/digest/weekly', optionalAuth, async (req: AuthRequest, res) => {
    try {
      let leaderIds =
        typeof req.query.leaderIds === 'string' && req.query.leaderIds.trim().length > 0
          ? req.query.leaderIds.split(',').filter(Boolean)
          : undefined;
      let domains =
        typeof req.query.domains === 'string' && req.query.domains.trim().length > 0
          ? (req.query.domains.split(',').filter(Boolean) as DomainTag[])
          : undefined;

      if (!leaderIds && !domains && req.user) {
        const wl = await getUserWatchlist(req.user.uid);
        if (wl.leaderIds.length > 0) leaderIds = wl.leaderIds;
        if (wl.domains.length > 0) domains = wl.domains;
      }

      const digest = await buildWeeklyDigest({ leaderIds, domains });

      if (req.query.withAi === '1') {
        try {
          digest.aiExecutiveSummary = await generateWeeklyDigestSummary({
            scopeSummary: digest.scopeSummary,
            highlights: digest.watchlistHighlights.map((v) => ({
              leaderName: v.leader.name,
              domainTag: v.domainTag,
              summary: v.summary,
              publishedAt: v.publishedAt,
            })),
            shifts: digest.attitudeShifts.map((s) => ({
              leaderName: s.leaderName,
              domainTag: s.domainTag,
              earlierYear: s.earlierYear,
              earlierSummary: s.earlierSummary,
              laterYear: s.laterYear,
              laterSummary: s.laterSummary,
            })),
          });
        } catch (aiErr) {
          return res.status(500).json({
            error:
              aiErr instanceof Error
                ? `AI 专属周报摘要生成失败：${aiErr.message}`
                : 'AI 专属周报摘要生成失败',
          });
        }
      }

      return res.json(digest);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载本周共识偏移简报失败',
      });
    }
  });

  // Personal Research Thesis Notebooks CRUD
  app.get('/api/notebooks', optionalAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.json({ notebooks: [], persisted: false });
      }
      const notebooks = await listUserNotebooks(req.user.uid);
      return res.json({ notebooks, persisted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载研报本失败',
      });
    }
  });

  app.post('/api/notebooks', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = CreateNotebookBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请输入研报主题名称' });
      }
      const notebook = await createUserNotebook(req.user!.uid, parsed.data);
      return res.status(201).json({ notebook });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '创建研报本失败',
      });
    }
  });

  app.patch('/api/notebooks/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = UpdateNotebookBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '研报本更新字段无效' });
      }
      const ok = await updateUserNotebook(req.user!.uid, req.params.id, parsed.data);
      if (!ok) return res.status(404).json({ error: '未找到该研报本' });
      return res.json({ updated: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '更新研报本失败',
      });
    }
  });

  app.delete('/api/notebooks/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const ok = await deleteUserNotebook(req.user!.uid, req.params.id);
      if (!ok) return res.status(404).json({ error: '未找到该研报本' });
      return res.json({ deleted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '删除研报本失败',
      });
    }
  });

  app.post('/api/notebooks/:id/items', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = AddNotebookItemBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '收藏条目字段不完整' });
      }
      const item = await addNotebookItem(req.user!.uid, req.params.id, parsed.data);
      if (!item) return res.status(404).json({ error: '目标研报本不存在' });
      return res.status(201).json({ item });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '收入研报本失败',
      });
    }
  });

  app.patch('/api/notebooks/items/:itemId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = UpdateNotebookItemNoteSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '笔记内容格式无效' });
      }
      const ok = await updateNotebookItemNote(
        req.user!.uid,
        req.params.itemId,
        parsed.data.personalNote
      );
      if (!ok) return res.status(404).json({ error: '未找到该条目' });
      return res.json({ updated: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '保存笔记失败',
      });
    }
  });

  app.delete('/api/notebooks/items/:itemId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const ok = await deleteNotebookItem(req.user!.uid, req.params.itemId);
      if (!ok) return res.status(404).json({ error: '未找到该条目' });
      return res.json({ deleted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '移除条目失败',
      });
    }
  });

  // Paper-to-Product Bridge Tracking
  app.get('/api/paper-product-bridges', optionalAuth, async (req, res) => {
    try {
      const domainTag = typeof req.query.domain === 'string' ? req.query.domain : null;
      const stage = typeof req.query.stage === 'string' ? req.query.stage : null;
      const bridges = await listPaperProductBridges({ domainTag, stage });
      return res.json({ bridges });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载科研→产业追踪失败',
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
