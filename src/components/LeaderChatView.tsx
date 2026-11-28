import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  Search,
  SendHorizontal,
  Trash2,
  Users,
} from 'lucide-react';
import { apiDelete, apiGet, apiPost } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';
import { formatDateShort } from '../lib/format.ts';
import type {
  LeaderChatMessageRecord,
  LeaderRecord,
  LeaderSkillConfig,
  RoundtableResponse,
  ViewpointRecord,
} from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';

interface LeaderChatViewProps {
  leaders: LeaderRecord[];
  initialLeaderId?: string | null;
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (leaderId: string) => void;
}

const INPUT_TEMPLATES = [
  {
    title: '评审创业 / 产品构想',
    prompt:
      '我正在规划一个面向中小企业的 AI 垂直工作流产品：基于通用大模型封装行业模板，帮助财务与运营团队自动汇总跨系统报表并生成日报。请用你的视角直接点评这个方向在未来 3 年的真实壁垒与最大风险。',
  },
  {
    title: '拆解行业趋势 / 投资判断',
    prompt:
      '近期市场普遍认为：2027-2029 年 AI 资本开支增速将见顶，基础设施红利将迅速转向纯应用层软件。你怎么看这个判断？哪些隐含前提可能是错的？',
  },
  {
    title: '请用你的框架评估决策',
    prompt:
      '如果我现在准备把团队未来 24 个月的研发预算押注在“多智能体自主编排”和“行业私有数据沉淀”两个方向上，你会如何分配优先级？有哪些我必须避开的坑？',
  },
];

export function LeaderChatView({
  leaders,
  initialLeaderId,
  onSelectEvidence,
  onOpenLeader,
}: LeaderChatViewProps) {
  const { user, openAuthModal } = useAuth();
  const { t } = useLanguage();
  const { openSaveToNotebook } = useResearchWorkspace();
  const [mode, setMode] = useState<'single' | 'roundtable'>('single');

  const [selectedLeaderId, setSelectedLeaderId] = useState<string>(
    initialLeaderId || leaders[0]?.id || ''
  );
  const [leaderSearch, setLeaderSearch] = useState('');
  const [activeSkill, setActiveSkill] = useState<LeaderSkillConfig | null>(null);
  const [skillViewpointCount, setSkillViewpointCount] = useState<number>(0);
  const [showSkillCard, setShowSkillCard] = useState(false);

  const [messagesByLeader, setMessagesByLeader] = useState<
    Record<string, LeaderChatMessageRecord[]>
  >({});
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  // Multi-Skill Roundtable state
  const [roundtableLeaderIds, setRoundtableLeaderIds] = useState<string[]>([]);
  const [roundtableInput, setRoundtableInput] = useState('');
  const [roundtableLoading, setRoundtableLoading] = useState(false);
  const [roundtableError, setRoundtableError] = useState<string | null>(null);
  const [roundtableSessions, setRoundtableSessions] = useState<RoundtableResponse[]>([]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (roundtableLeaderIds.length === 0 && leaders.length >= 3) {
      const preferredNames = ['Sam Altman', 'Yann LeCun', 'Jensen Huang'];
      const matched = preferredNames
        .map((n) => leaders.find((l) => l.name === n)?.id)
        .filter((id): id is string => Boolean(id));
      setRoundtableLeaderIds(
        matched.length >= 2 ? matched : leaders.slice(0, 3).map((l) => l.id)
      );
    }
  }, [leaders, roundtableLeaderIds.length]);

  useEffect(() => {
    if (initialLeaderId) {
      setSelectedLeaderId(initialLeaderId);
    } else if (!selectedLeaderId && leaders.length > 0) {
      setSelectedLeaderId(leaders[0].id);
    }
  }, [initialLeaderId, leaders, selectedLeaderId]);

  const activeLeader = useMemo(
    () => leaders.find((l) => l.id === selectedLeaderId) ?? leaders[0] ?? null,
    [leaders, selectedLeaderId]
  );

  // Load latest Skill config + persisted history whenever selected leader or user changes
  useEffect(() => {
    if (!activeLeader) return;
    let cancelled = false;
    setError(null);
    setLoadingHistory(true);

    Promise.all([
      apiGet<{ skill: LeaderSkillConfig; viewpointCount: number }>(
        `/api/leaders/${encodeURIComponent(activeLeader.id)}/skill`
      ),
      apiGet<{ messages: LeaderChatMessageRecord[]; persisted: boolean }>(
        `/api/chat/leader/${encodeURIComponent(activeLeader.id)}/history`
      ),
    ])
      .then(([skillRes, histRes]) => {
        if (cancelled) return;
        setActiveSkill(skillRes.skill);
        setSkillViewpointCount(skillRes.viewpointCount);
        if (histRes.persisted) {
          setMessagesByLeader((prev) => ({
            ...prev,
            [activeLeader.id]: histRes.messages,
          }));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setActiveSkill(activeLeader.skillConfig);
          setError(err instanceof Error ? err.message : '加载大佬 Skill 失败');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeLeader, user?.uid]);

  const currentMessages = activeLeader ? messagesByLeader[activeLeader.id] ?? [] : [];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [currentMessages.length, sending]);

  const filteredLeaders = useMemo(() => {
    const q = leaderSearch.trim().toLowerCase();
    if (!q) return leaders;
    return leaders.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        (l.nameCn ?? '').toLowerCase().includes(q) ||
        l.company.toLowerCase().includes(q) ||
        l.skillConfig.skillName.toLowerCase().includes(q)
    );
  }, [leaders, leaderSearch]);

  const sendMessage = async (textOverride?: string) => {
    if (!activeLeader) return;
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    const leaderId = activeLeader.id;
    const prevMessages = messagesByLeader[leaderId] ?? [];
    const optimisticUser: LeaderChatMessageRecord = {
      id: `local-user-${Date.now()}`,
      role: 'user',
      content: text,
      skillName: activeSkill?.skillName ?? activeLeader.skillConfig.skillName,
      citations: [],
      createdAt: new Date().toISOString(),
    };

    setMessagesByLeader((prev) => ({
      ...prev,
      [leaderId]: [...(prev[leaderId] ?? []), optimisticUser],
    }));
    if (!textOverride) setInput('');
    setSending(true);
    setError(null);

    try {
      const res = await apiPost<{
        reply: string;
        skillName: string;
        citations: Array<{ index: number; viewpoint: ViewpointRecord }>;
      }>('/api/chat/leader', {
        leaderId,
        message: text,
        history: prevMessages.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      });

      const assistantMsg: LeaderChatMessageRecord = {
        id: `local-assistant-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        skillName: res.skillName,
        citations: res.citations ?? [],
        createdAt: new Date().toISOString(),
      };

      setMessagesByLeader((prev) => ({
        ...prev,
        [leaderId]: [...(prev[leaderId] ?? []), assistantMsg],
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : '发送失败，请稍后重试');
    } finally {
      setSending(false);
    }
  };

  const handleClearChat = async () => {
    if (!activeLeader) return;
    const leaderId = activeLeader.id;
    setMessagesByLeader((prev) => ({ ...prev, [leaderId]: [] }));
    if (user) {
      try {
        await apiDelete(`/api/chat/leader/${encodeURIComponent(leaderId)}/history`);
      } catch {
        // Non-blocking
      }
    }
  };

  const handleCopyReply = async (msg: LeaderChatMessageRecord) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedMsgId(msg.id);
      setTimeout(() => setCopiedMsgId((cur) => (cur === msg.id ? null : cur)), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  const renderContentWithCitations = (
    content: string,
    citations: Array<{ index: number; viewpoint: ViewpointRecord }>
  ) => {
    if (!citations || citations.length === 0) return content;
    const byIdx = new Map(citations.map((c) => [c.index, c.viewpoint]));
    const parts = content.split(/(\[\d+\])/g);
    return parts.map((part, i) => {
      const m = part.match(/^\[(\d+)\]$/);
      if (m) {
        const vp = byIdx.get(Number(m[1]));
        if (vp) {
          return (
            <button
              key={i}
              onClick={() => onSelectEvidence(vp)}
              className="inline-flex items-center font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline mx-0.5"
              title={`点击溯源原声：${vp.summary}`}
            >
              [{m[1]}]
            </button>
          );
        }
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  const skill = activeSkill ?? activeLeader?.skillConfig ?? null;

  const toggleRoundtableLeader = (leaderId: string) => {
    setRoundtableLeaderIds((prev) => {
      if (prev.includes(leaderId)) {
        return prev.filter((id) => id !== leaderId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), leaderId];
      }
      return [...prev, leaderId];
    });
  };

  const applyRoundtablePreset = (names: string[]) => {
    const matched = names
      .map((n) => leaders.find((l) => l.name === n)?.id)
      .filter((id): id is string => Boolean(id));
    if (matched.length >= 2) {
      setRoundtableLeaderIds(matched.slice(0, 3));
    }
  };

  const runRoundtable = async (promptOverride?: string) => {
    const text = (promptOverride ?? roundtableInput).trim();
    if (!text || roundtableLoading) return;
    if (roundtableLeaderIds.length < 2) {
      setRoundtableError('请至少选择 2 位大佬参与圆桌会诊（最多 3 位）。');
      return;
    }
    setRoundtableLoading(true);
    setRoundtableError(null);
    if (!promptOverride) setRoundtableInput('');

    try {
      const res = await apiPost<RoundtableResponse>('/api/chat/roundtable', {
        leaderIds: roundtableLeaderIds,
        message: text,
      });
      setRoundtableSessions((prev) => [res, ...prev]);
    } catch (err) {
      setRoundtableError(err instanceof Error ? err.message : '圆桌会诊调用失败，请稍后重试');
    } finally {
      setRoundtableLoading(false);
    }
  };

  const formatRoundtableForNotebook = (session: RoundtableResponse) => {
    const names = session.replies.map((r) => r.leader.name).join(' × ');
    const lines = [
      `议题：${session.prompt}`,
      '',
      '【共同盲区与隐含风险】',
      ...session.synthesis.sharedBlindSpots.map((s) => `- ${s}`),
      '',
      '【跨立场底层共识】',
      ...session.synthesis.consensusPoints.map((s) => `- ${s}`),
      '',
      '【核心分歧交锋】',
      ...session.synthesis.coreDivergences.map((s) => `- ${s}`),
      '',
      `【30天行动建议】${session.synthesis.actionableNextStep}`,
    ];
    return {
      title: `圆桌会诊（${names}）：${session.prompt.slice(0, 36)}`,
      excerpt: lines.join('\n'),
    };
  };

  return (
    <div className="space-y-4">
      {/* Page Title Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            与大佬对话 & 多大佬圆桌会诊
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            每位大佬的价值观、能力圈与思考框架均封装为独立 Skill；支持单人深度审视，或同时召唤 2–3 位立场不同的大佬圆桌交锋。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          {/* Mode Segmented Toggle */}
          <div
            className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
            role="group"
            aria-label="对话模式切换"
          >
            <button
              onClick={() => setMode('single')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'single'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t('单人深度对话', '1-on-1 Chat')}
            </button>
            <button
              onClick={() => setMode('roundtable')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'roundtable'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              {t('多大佬圆桌会诊', 'Multi-Leader Roundtable')}
            </button>
          </div>
        </div>
      </div>

      {mode === 'roundtable' ? (
        <div className="space-y-5">
          {/* Roundtable Seat Selector & Composer */}
          <div className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  选择圆桌席位（已选 {roundtableLeaderIds.length} / 3 位，至少 2 位）
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  系统将并行调用每位大佬的独立 Skill 与原声档案点评你的议题，再自动提炼共同盲区、共识与核心分歧。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  {
                    label: '扩展派 × 世界模型 × 算力',
                    names: ['Sam Altman', 'Yann LeCun', 'Jensen Huang'],
                  },
                  {
                    label: '科研安全 × 对齐派 × 商业云',
                    names: ['Geoffrey Hinton', 'Dario Amodei', 'Satya Nadella'],
                  },
                  {
                    label: '具身制造 × 空间智能 × 算力',
                    names: ['Elon Musk', 'Fei-Fei Li', 'Jensen Huang'],
                  },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyRoundtablePreset(preset.names)}
                    className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    预设：{preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Compact Leader Toggle Grid */}
            <div className="flex flex-wrap gap-1.5">
              {leaders.map((leader) => {
                const selected = roundtableLeaderIds.includes(leader.id);
                return (
                  <button
                    key={leader.id}
                    type="button"
                    onClick={() => toggleRoundtableLeader(leader.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-blue-600 bg-blue-600/10 text-blue-800 dark:text-blue-300 font-medium'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <LeaderAvatar
                      name={leader.name}
                      avatarUrl={leader.avatarUrl}
                      initials={leader.avatarInitials}
                      tone={leader.avatarTone}
                      size="xs"
                    />
                    <span>{leader.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Roundtable Prompt Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runRoundtable();
              }}
              className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800"
            >
              <textarea
                rows={3}
                value={roundtableInput}
                onChange={(e) => setRoundtableInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void runRoundtable();
                  }
                }}
                placeholder="输入你的创业方案、投资逻辑、技术路线抉择或长文观点，让选中的 2–3 位大佬同时进行多视角压力测试..."
                className="w-full p-3 text-sm leading-relaxed rounded-md bg-slate-50 dark:bg-[#141821] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25 resize-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {INPUT_TEMPLATES.map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void runRoundtable(tpl.prompt)}
                      disabled={roundtableLoading || roundtableLeaderIds.length < 2}
                      className="text-xs text-blue-700 dark:text-blue-400 hover:underline disabled:opacity-40 whitespace-nowrap"
                    >
                      试问：{tpl.title}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={
                    roundtableLoading ||
                    roundtableLeaderIds.length < 2 ||
                    roundtableInput.trim().length === 0
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0"
                >
                  {roundtableLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <SendHorizontal className="w-3.5 h-3.5" />
                  )}
                  {roundtableLoading
                    ? `正在并行调用 ${roundtableLeaderIds.length} 位大佬 Skill...`
                    : `发起 ${roundtableLeaderIds.length} 人圆桌会诊`}
                </button>
              </div>
            </form>

            {roundtableError && (
              <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {roundtableError}
              </div>
            )}
          </div>

          {/* Roundtable Results Feed */}
          {roundtableLoading && roundtableSessions.length === 0 && (
            <div className="p-10 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-center space-y-2">
              <Loader2 className="w-5 h-5 animate-spin text-slate-500 mx-auto" />
              <p className="text-xs text-slate-600 dark:text-slate-300">
                正在并行调用所选大佬的独立 Skill、检索各自原声档案并生成主持综合研判...
              </p>
            </div>
          )}

          {roundtableSessions.length === 0 && !roundtableLoading ? (
            <div className="p-10 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                尚未发起圆桌会诊
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                挑选 2–3 位理念差异鲜明的大佬（如 Sam Altman × Yann LeCun × Jensen Huang），输入你的核心判断，一键压力测试隐含假设。
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {roundtableSessions.map((session, sIdx) => (
                <article
                  key={`${session.createdAt}-${sIdx}`}
                  className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  {/* Roundtable Prompt Header */}
                  <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          圆桌议题
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{session.replies.map((r) => r.leader.name).join(' × ')}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDateShort(session.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {session.prompt}
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        const formatted = formatRoundtableForNotebook(session);
                        openSaveToNotebook({
                          itemType: 'roundtable',
                          title: formatted.title,
                          excerpt: formatted.excerpt,
                          metadata: {
                            leaders: session.replies.map((r) => r.leader.name),
                          },
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11141B] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 self-start sm:self-auto"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      整场圆桌收入研报本
                    </button>
                  </div>

                  {/* Moderator Synthesis Strip (4 Structured Blocks) */}
                  <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-blue-50/30 dark:bg-blue-950/15 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1.5">
                        <h3 className="text-xs font-semibold text-amber-800 dark:text-amber-400">
                          共同盲区与隐含风险
                        </h3>
                        <ul className="space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                          {session.synthesis.sharedBlindSpots.map((item, i) => (
                            <li key={i}>· {item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                          跨立场底层共识
                        </h3>
                        <ul className="space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                          {session.synthesis.consensusPoints.map((item, i) => (
                            <li key={i}>· {item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-xs font-semibold text-blue-800 dark:text-blue-400">
                          核心分歧交锋
                        </h3>
                        <ul className="space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                          {session.synthesis.coreDivergences.map((item, i) => (
                            <li key={i}>· {item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {session.synthesis.actionableNextStep && (
                      <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          未来 30 天最应验证的动作：
                        </span>
                        {session.synthesis.actionableNextStep}
                      </div>
                    )}
                  </div>

                  {/* Independent Leader Skill Replies Grid */}
                  <div
                    className={`grid grid-cols-1 ${
                      session.replies.length === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
                    } divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800`}
                  >
                    {session.replies.map((rep) => (
                      <div key={rep.leader.id} className="p-5 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                            <button
                              onClick={() => onOpenLeader(rep.leader.id)}
                              className="flex items-center gap-2.5 min-w-0 group text-left"
                            >
                              <LeaderAvatar
                                name={rep.leader.name}
                                avatarUrl={rep.leader.avatarUrl}
                                initials={rep.leader.avatarInitials}
                                tone={rep.leader.avatarTone}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:underline truncate">
                                  {rep.leader.name}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {rep.skillName}
                                </p>
                              </div>
                            </button>
                            <button
                              onClick={() =>
                                openSaveToNotebook({
                                  itemType: 'chat',
                                  title: `${rep.leader.name}（${rep.skillName}）圆桌点评`,
                                  excerpt: `议题：${session.prompt}\n\n${rep.reply}`,
                                })
                              }
                              className="p-1.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                              title="收藏该大佬点评"
                            >
                              <BookmarkPlus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="text-xs leading-6 text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                            {renderContentWithCitations(rep.reply, rep.citations)}
                          </div>
                        </div>

                        {rep.citations && rep.citations.length > 0 && (
                          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1">
                            <p className="text-[10px] font-medium text-slate-400">
                              引用的原声证据
                            </p>
                            {rep.citations.slice(0, 3).map((c) => (
                              <button
                                key={`${rep.leader.id}-c-${c.index}`}
                                onClick={() => onSelectEvidence(c.viewpoint)}
                                className="w-full text-left flex items-baseline justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400"
                              >
                                <span className="truncate">
                                  <span className="font-mono font-semibold text-blue-700 dark:text-blue-400 mr-1">
                                    [{c.index}]
                                  </span>
                                  {c.viewpoint.summary}
                                </span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>

      {/* Mobile Leader Selector */}
      <div className="lg:hidden">
        <select
          value={selectedLeaderId}
          onChange={(e) => setSelectedLeaderId(e.target.value)}
          className="w-full h-10 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
          aria-label="选择对话大佬"
        >
          {leaders.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name} ({l.company}) — {l.skillConfig.skillName}
            </option>
          ))}
        </select>
      </div>

      {/* Main Two-Pane Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch min-h-[620px]">
        {/* Left Pane: Leader Skill Directory */}
        <aside className="hidden lg:flex lg:col-span-4 xl:col-span-3 flex-col rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[calc(100vh-14.5rem)] min-h-[620px]">
          <div className="p-3 border-b border-slate-200 dark:border-slate-800">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={leaderSearch}
                onChange={(e) => setLeaderSearch(e.target.value)}
                placeholder="筛选大佬或 Skill..."
                className="w-full h-8 pl-8 pr-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredLeaders.map((leader) => {
              const active = leader.id === activeLeader?.id;
              return (
                <button
                  key={leader.id}
                  onClick={() => setSelectedLeaderId(leader.id)}
                  className={`w-full text-left px-3.5 py-3 transition-colors flex items-start gap-2.5 ${
                    active
                      ? 'bg-slate-100/90 dark:bg-slate-800/80'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                  }`}
                >
                  <LeaderAvatar
                    name={leader.name}
                    avatarUrl={leader.avatarUrl}
                    initials={leader.avatarInitials}
                    tone={leader.avatarTone}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {leader.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {leader.company}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {leader.skillConfig.skillName}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Pane: Active Skill Conversation Canvas */}
        <section className="lg:col-span-8 xl:col-span-9 flex flex-col rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[calc(100vh-14.5rem)] min-h-[620px]">
          {activeLeader && skill ? (
            <>
              {/* Chat Header */}
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <LeaderAvatar
                    name={activeLeader.name}
                    avatarUrl={activeLeader.avatarUrl}
                    initials={activeLeader.avatarInitials}
                    tone={activeLeader.avatarTone}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onOpenLeader(activeLeader.id)}
                        className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:underline truncate"
                      >
                        {activeLeader.name}
                        {activeLeader.nameCn ? ` · ${activeLeader.nameCn}` : ''}
                      </button>
                      <span className="text-xs text-slate-400 hidden sm:inline">
                        {activeLeader.company}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-blue-700 dark:text-blue-400 truncate">
                        调用 Skill：{skill.skillName}
                      </span>
                      {skill.useDatabaseViewpoints && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            挂载 {skillViewpointCount} 条原声证据
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setShowSkillCard((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    {showSkillCard ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                    Skill 详情
                  </button>
                  {currentMessages.length > 0 && (
                    <button
                      onClick={() => void handleClearChat()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                      title="清空当前对话"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      清空
                    </button>
                  )}
                </div>
              </div>

              {/* Collapsible Active Skill Transparency Drawer */}
              {showSkillCard && (
                <div className="px-5 py-4 bg-slate-50/90 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 space-y-3 text-xs shrink-0 max-h-72 overflow-y-auto">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-slate-700 dark:text-slate-200 font-medium">
                      {skill.personaSummary}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                    <div className="space-y-1">
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                        价值观
                      </h4>
                      <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                        {skill.coreValues.map((v, i) => (
                          <li key={i}>· {v}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                        核心能力圈
                      </h4>
                      <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                        {skill.coreCapabilities.map((c, i) => (
                          <li key={i}>· {c}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                        思考方式与框架
                      </h4>
                      <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                        {skill.thinkingFrameworks.map((f, i) => (
                          <li key={i}>· {f}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Message Thread Viewport */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
                {loadingHistory && currentMessages.length === 0 ? (
                  <div className="space-y-3 animate-pulse">
                    <div className="h-16 bg-slate-100 dark:bg-slate-800 rounded-lg w-3/4" />
                    <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-lg w-5/6" />
                  </div>
                ) : currentMessages.length === 0 ? (
                  <div className="max-w-2xl mx-auto py-4 space-y-6">
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        把你的想法、方案或文章发给 {activeLeader.name}
                      </p>
                      <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {skill.personaSummary}
                      </p>
                    </div>

                    {skill.evaluationChecklist.length > 0 && (
                      <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                        <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          TA 审视你输入内容时的固定检查清单
                        </h3>
                        <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                          {skill.evaluationChecklist.map((item, idx) => (
                            <li key={idx}>
                              <span className="font-mono tabular-nums text-slate-400 mr-1.5">
                                0{idx + 1}.
                              </span>
                              {item}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    <div className="space-y-2">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        或直接点击以下高频投研/创业场景试聊：
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        {INPUT_TEMPLATES.map((tpl, idx) => (
                          <button
                            key={idx}
                            onClick={() => void sendMessage(tpl.prompt)}
                            className="text-left p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition-colors space-y-1"
                          >
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {tpl.title}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                              {tpl.prompt}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  currentMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === 'user' ? 'items-end' : 'items-start'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <div className="max-w-2xl px-4 py-3 rounded-lg bg-slate-900 text-slate-50 dark:bg-slate-100 dark:text-slate-900 text-sm leading-relaxed whitespace-pre-wrap">
                          {msg.content}
                        </div>
                      ) : (
                        <div className="w-full max-w-3xl p-4 sm:p-5 rounded-lg bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200/70 dark:border-slate-800">
                            <div className="flex items-center gap-2 min-w-0">
                              <LeaderAvatar
                                name={activeLeader.name}
                                avatarUrl={activeLeader.avatarUrl}
                                initials={activeLeader.avatarInitials}
                                tone={activeLeader.avatarTone}
                                size="xs"
                              />
                              <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {activeLeader.name}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate text-[11px]">
                                {msg.skillName || skill.skillName}
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <button
                                onClick={() =>
                                  openSaveToNotebook({
                                    itemType: 'chat',
                                    title: `${activeLeader.name}（${msg.skillName || skill.skillName}）深度点评`,
                                    excerpt: msg.content,
                                  })
                                }
                                className="inline-flex items-center gap-1 text-[11px] hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
                                title="收入个人研报本"
                              >
                                <BookmarkPlus className="w-3 h-3" />
                                收藏
                              </button>
                              <button
                                onClick={() => void handleCopyReply(msg)}
                                className="inline-flex items-center gap-1 text-[11px] hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
                              >
                                {copiedMsgId === msg.id ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                {copiedMsgId === msg.id ? '已复制' : '复制'}
                              </button>
                            </div>
                          </div>

                          <div className="text-sm leading-7 text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                            {renderContentWithCitations(msg.content, msg.citations)}
                          </div>

                          {msg.citations && msg.citations.length > 0 && (
                            <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 space-y-1.5">
                              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                本条回应引用的真实原声档案（点击打开溯源抽屉）
                              </p>
                              <div className="space-y-1">
                                {msg.citations.map((c) => (
                                  <button
                                    key={`${msg.id}-cite-${c.index}`}
                                    onClick={() => onSelectEvidence(c.viewpoint)}
                                    className="w-full text-left flex items-baseline justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                                  >
                                    <span className="truncate">
                                      <span className="font-mono font-semibold text-blue-700 dark:text-blue-400 mr-1.5">
                                        [{c.index}]
                                      </span>
                                      {c.viewpoint.summary}
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                                      {formatDateShort(c.viewpoint.publishedAt)}
                                      <ExternalLink className="w-3 h-3" />
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}

                {sending && (
                  <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 py-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>
                      {activeLeader.name} 正在调用「{skill.skillName}」审视你的内容...
                    </span>
                  </div>
                )}

                {error && (
                  <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                    {error}
                  </div>
                )}
              </div>

              {/* Composer */}
              <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 shrink-0">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendMessage();
                  }}
                  className="flex flex-col gap-2"
                >
                  <textarea
                    rows={3}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void sendMessage();
                      }
                    }}
                    placeholder={`粘贴你的产品方案、行业文章、投资逻辑或问题，问问 ${activeLeader.name} 的看法（Enter 发送，Shift+Enter 换行）...`}
                    className="w-full p-3 text-sm leading-relaxed rounded-md bg-white dark:bg-[#141821] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25 resize-none"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      {user
                        ? '已登录：对话记录将自动同步保存至云端数据库'
                        : (
                          <span>
                            {t('当前为访客模式：可直接对话，', 'Guest mode: chat freely or ')}
                            <button
                              type="button"
                              onClick={openAuthModal}
                              className="underline font-medium text-slate-700 dark:text-slate-300"
                            >
                              {t('登录账号', 'sign in')}
                            </button>
                            {t('后可持久化保存记录', ' to persist history')}
                          </span>
                        )}
                    </span>
                    <button
                      type="submit"
                      disabled={sending || input.trim().length === 0}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0"
                    >
                      {sending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <SendHorizontal className="w-3.5 h-3.5" />
                      )}
                      发送给 {activeLeader.name}
                    </button>
                  </div>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
              正在加载大佬列表...
            </div>
          )}
        </section>
      </div>
        </>
      )}
    </div>
  );
}
