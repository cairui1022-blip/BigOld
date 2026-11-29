import { forecastTarget } from '../lib/forecastTimeline.ts';
import { ForecastEntryCard } from './ForecastEntryCard.tsx';
import { ViewpointDates } from './ViewpointDates.tsx';
import { ViewpointEvidenceStatus } from './ViewpointEvidenceStatus.tsx';
import { publicEvidenceUrl } from '../lib/sourceEvidence.ts';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookmarkPlus,
  ExternalLink,
  MessageSquare,
  Scale,
  Search,
  Star,
} from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import { LEADER_CATEGORIES } from '../lib/constants.ts';
import {
  formatDateShort,
  PLATFORM_LABELS,
  predictionReviewStatus,
  VIEWPOINT_TYPE_LABELS,
} from '../lib/format.ts';
import { localizeCategory, useLanguage } from '../context/LanguageContext.tsx';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';
import type {
  LeaderProfileResponse,
  LeaderRecord,
  ViewpointRecord,
} from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';
import { LeaderBiographySection } from './LeaderBiographySection.tsx';

interface LeaderProfileViewProps {
  leaders: LeaderRecord[];
  selectedLeaderId: string | null;
  onSelectLeader: (leaderId: string | null) => void;
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onStartPk: (leaderId: string, domainTag: string) => void;
  onChatWithLeader: (leaderId: string) => void;
}

const CATEGORIES = ['全部人物', ...LEADER_CATEGORIES] as const;
const SEARCH_ALIASES: Record<string, string> = {
  'John Ternus': '苹果CEO 苹果首席执行官',
  'Larry Page': '谷歌联合创始人',
  'Sergey Brin': '谷歌联合创始人 谢尔盖布林',
  'Mark Zuckerberg': '扎克伯克 扎克伯格',
};

function normalizeSearch(value: string) {
  return value.toLowerCase().replace(/[\s·・\-]+/g, '');
}

export function LeaderProfileView({
  leaders,
  selectedLeaderId,
  onSelectLeader,
  onSelectEvidence,
  onStartPk,
  onChatWithLeader,
}: LeaderProfileViewProps) {
  const { isLeaderFollowed, toggleLeaderFollow, openSaveToNotebook } = useResearchWorkspace();
  const { lang, t } = useLanguage();
  const [category, setCategory] = useState<string>('全部人物');
  const [search, setSearch] = useState('');
  const [loadedProfile, setProfile] = useState<LeaderProfileResponse | null>(null);
  const profile = loadedProfile?.leader.id === selectedLeaderId ? loadedProfile : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evolutionDomain, setEvolutionDomain] = useState<string>('');
  const [roadmapMode, setRoadmapMode] = useState<'future' | 'archive'>('future');

  useEffect(() => {
    if (!selectedLeaderId) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);

    apiGet<LeaderProfileResponse>(`/api/leaders/${encodeURIComponent(selectedLeaderId)}`)
      .then((res) => {
        if (cancelled) return;
        setProfile(res);
        const domains = Object.keys(res.evolutionByDomain);
        // Prefer a domain that has multiple years for timeline showcase
        const multiYear = domains.find((d) => res.evolutionByDomain[d].length >= 2);
        setEvolutionDomain(multiYear ?? domains[0] ?? '');
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '加载大佬档案失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedLeaderId]);

  const filteredLeaders = useMemo(() => {
    const q = normalizeSearch(search);
    return leaders.filter((l) => {
      if (category !== '全部人物' && l.category !== category) return false;
      if (!q) return true;
      return (
        [l.name, l.nameCn ?? '', l.company, l.title, SEARCH_ALIASES[l.name] ?? '']
          .some(value => normalizeSearch(value).includes(q))
      );
    });
  }, [leaders, category, search]);

  // Directory mode
  if (!selectedLeaderId) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {t('大佬思想库', 'Leader Thought Library')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {t(
                '追踪国内外科技、能源、医药、制造物流、金融和政策领域人物的公开观点与时间线。',
                'Follow public statements and timelines from leaders across technology, energy, life sciences, manufacturing, logistics, finance and policy.'
              )}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {t(`已收录 ${leaders.length} 位领袖`, `${leaders.length} Leaders Indexed`)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  category === cat
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                }`}
              >
                {cat === '全部人物' ? t('全部人物', 'All Leaders') : localizeCategory(cat, lang)}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('搜索姓名、中文名或公司...', 'Search name or company...')}
              className="w-full h-9 pl-9 pr-3 text-xs rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredLeaders.map((leader) => {
            const followed = isLeaderFollowed(leader.id);
            return (
              <div
                key={leader.id}
                onClick={() => onSelectLeader(leader.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectLeader(leader.id);
                  }
                }}
                className="text-left p-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex flex-col justify-between gap-4 group cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <LeaderAvatar
                        initials={leader.avatarInitials}
                        tone={leader.avatarTone}
                        name={leader.name}
                        avatarUrl={leader.avatarUrl}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors truncate">
                          {leader.name}
                          {leader.nameCn ? ` · ${leader.nameCn}` : ''}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {leader.company} · {leader.title}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void toggleLeaderFollow(leader.id);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                        followed
                          ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                      title={followed ? '取消关注' : '加入我的关注列表'}
                    >
                      <Star
                        className={`w-3 h-3 ${followed ? 'fill-amber-500 text-amber-500' : ''}`}
                      />
                      {followed ? '已关注' : '关注'}
                    </button>
                  </div>

                  {leader.coreValues[0] && (
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        核心信条：
                      </span>
                      {leader.coreValues[0].title} — {leader.coreValues[0].detail}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{leader.category}</span>
                  <span className="font-mono tabular-nums">
                    {leader.viewpointCount ?? 0} 条原子观点
                    {leader.xHandle ? ` · ${leader.xHandle}` : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Single Leader Deep-Dive Profile
  const evolutionDomains = profile ? Object.keys(profile.evolutionByDomain) : [];
  const now = new Date();
  const twoYearsAgo = new Date(now);
  twoYearsAgo.setUTCFullYear(now.getUTCFullYear() - 2);
  const earliestRecentDay = formatDateShort(twoYearsAgo.toISOString());
  const latestRecentDay = formatDateShort(now.toISOString());
  const recentStatements = profile?.allViewpoints.filter(viewpoint => {
    const day = formatDateShort(viewpoint.publishedAt);
    return viewpoint.sourceDateVerified && day >= earliestRecentDay && day <= latestRecentDay;
  }) ?? [];

  const activeTimeline =
    profile && evolutionDomain ? profile.evolutionByDomain[evolutionDomain] ?? [] : [];

  return (
    <div className="space-y-8">
      {/* Back & Leader Identity Bar */}
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800 space-y-4">
        <button
          onClick={() => onSelectLeader(null)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          返回大佬思想库
        </button>

        {loading && !profile ? (
          <div className="h-16 bg-slate-100 dark:bg-slate-800 rounded-lg animate-pulse" />
        ) : error ? (
          <div className="p-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        ) : profile ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <LeaderAvatar
                initials={profile.leader.avatarInitials}
                tone={profile.leader.avatarTone}
                name={profile.leader.name}
                avatarUrl={profile.leader.avatarUrl}
                size="lg"
              />
              <div className="min-w-0">
                <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                  {profile.leader.name}
                  {profile.leader.nameCn ? ` · ${profile.leader.nameCn}` : ''}
                </h1>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
                  <span>
                    {profile.leader.company} · {profile.leader.title}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{profile.leader.category}</span>
                  {profile.leader.xHandle && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{profile.leader.xHandle}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    已入库 {profile.allViewpoints.length} 条原子观点
                  </span>
                </div>
                {profile.portraitCredit?.kind === 'illustration' && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {t('AI 绘制肖像', 'AI-generated portrait')}
                    {profile.portraitCredit.referenceUrl && (
                      <a
                        href={profile.portraitCredit.referenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 underline underline-offset-2 hover:text-slate-900 dark:hover:text-slate-200"
                      >
                        {t('查看绘制参考', 'Reference photo')}
                      </a>
                    )}
                  </p>
                )}
                {profile.portraitCredit?.kind === 'photo' && (
                  <a
                    href={profile.portraitCredit.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block max-w-full break-words text-xs text-slate-500 underline underline-offset-2 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    {t('照片（头像裁切）', 'Photo (cropped)')} · {profile.portraitCredit.author} · {profile.portraitCredit.license}
                  </a>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
              <button
                onClick={() => void toggleLeaderFollow(profile.leader.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  isLeaderFollowed(profile.leader.id)
                    ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Star
                  className={`w-3.5 h-3.5 ${
                    isLeaderFollowed(profile.leader.id) ? 'fill-amber-500 text-amber-500' : ''
                  }`}
                />
                {isLeaderFollowed(profile.leader.id) ? '已关注' : '加入关注'}
              </button>
              <button
                onClick={() => onChatWithLeader(profile.leader.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                与 TA 对话
              </button>
              <button
                onClick={() => onStartPk(profile.leader.id, 'all')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Scale className="w-3.5 h-3.5" />
                PK 对比
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {profile && (
        <>
          <LeaderBiographySection biography={profile.biography} />

          {/* Section 1: Core Values (Horizontal 3-5 Cards) */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                01. 核心价值观与底层信条
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                跨年份高频提炼
              </span>
            </div>

            {profile.leader.coreValues.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                暂未提炼核心价值观摘要，可在投喂更多语料后补充。
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {profile.leader.coreValues.map((cv, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {cv.title}
                      </h3>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {cv.detail}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500 pt-1">
                      {cv.frequency}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section aria-label="个人预测时间线" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">预测与战略时间线</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  基准日 {profile.forecastTimeline.asOf} · 相对期限从发言或署名原文首发日计算
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {(['future', 'archive'] as const).map(mode => <button type="button" key={mode}
                  aria-pressed={roadmapMode === mode} onClick={() => setRoadmapMode(mode)}
                  className={`rounded-md border px-3 py-1.5 text-xs ${roadmapMode === mode
                    ? 'border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100'
                    : 'border-slate-200 dark:border-slate-800'}`}>
                  {mode === 'future' ? '未来十年' : '其他预测记录'}
                </button>)}
              </div>
            </div>
            {roadmapMode === 'future' ? (
              profile.forecastTimeline.windows.some(window => window.entries.length) ? (
                profile.forecastTimeline.windows.filter(window => window.entries.length).map(window => (
                  <section key={window.key} className="space-y-2">
                    <h3 className="text-xs font-semibold">{window.label} · {window.from} 至 {window.through}</h3>
                    {window.entries.map(entry => <ForecastEntryCard key={entry.viewpoint.id} entry={entry} onSelectEvidence={onSelectEvidence} asOf={profile.forecastTimeline.asOf} />)}
                  </section>
                ))
              ) : <p className="text-xs text-slate-500 dark:text-slate-400">未来十年暂无期限明确且可回查的记录。</p>
            ) : (
              ([
                ['expired', '已到期'], ['undated', '期限未明确'], ['beyond', '超过十年'], ['unverified', '信源待核'],
              ] as const).map(([key, label]) => {
                const entries = profile.forecastTimeline[key];
                return <details key={key} className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800">
                  <summary className="cursor-pointer text-xs font-semibold">{label} · {entries.length} 条</summary>
                  <div className="mt-2 space-y-2">
                    {entries.map(entry => <ForecastEntryCard key={entry.viewpoint.id} entry={entry} onSelectEvidence={onSelectEvidence} asOf={profile.forecastTimeline.asOf} />)}
                  </div>
                </details>;
              })
            )}
          </section>

          {/* Section 3: Prediction Track Record & Calibration Archive */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  03. 预测事后复盘与校准档案（Track Record）
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  仅基于公开事实与财报/产品交付节点客观核验历史判断，不做主观胜率打分。
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                有佐证 {profile.trackRecord.totalCalibrated} 条 · 待补证据 {profile.trackRecord.calibratedViewpoints.length - profile.trackRecord.totalCalibrated} 条
              </span>
            </div>

            {/* Clean Tabular Calibration Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-slate-200 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
              {[
                {
                  label: '已核验记录',
                  value: profile.trackRecord.totalCalibrated,
                  tone: 'text-slate-900 dark:text-slate-100',
                },
                {
                  label: '已兑现',
                  value: profile.trackRecord.fulfilled,
                  tone: 'text-emerald-700 dark:text-emerald-400',
                },
                {
                  label: '部分兑现',
                  value: profile.trackRecord.partiallyMet,
                  tone: 'text-blue-700 dark:text-blue-400',
                },
                {
                  label: '进度延期',
                  value: profile.trackRecord.delayed,
                  tone: 'text-amber-700 dark:text-amber-400',
                },
                {
                  label: '已证伪',
                  value: profile.trackRecord.falsified,
                  tone: 'text-red-700 dark:text-red-400',
                },
                {
                  label: '尚无复盘结果',
                  value: profile.trackRecord.pending,
                  tone: 'text-slate-500 dark:text-slate-400',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="px-4 py-3 bg-white dark:bg-[#11141B] space-y-1"
                >
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{stat.label}</p>
                  <p className={`text-lg font-mono tabular-nums font-semibold ${stat.tone}`}>
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {profile.trackRecord.calibratedViewpoints.length === 0 ? (
              <div className="p-6 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                该人物当前尚未录入到期预测的客观复盘事实；可在后台「观点纠偏管理」中补充核验结论与公开佐证链接。
              </div>
            ) : (
              <div className="bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
                {profile.trackRecord.calibratedViewpoints.map((vp) => (
                  <div
                    key={vp.id}
                    className="px-5 py-4 flex flex-col lg:flex-row lg:items-start justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <ViewpointEvidenceStatus viewpoint={vp} />
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {vp.domainTag}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          原预测发布于 {vp.sourceDateVerified ? formatDateShort(vp.publishedAt) : '信源待核'}
                          {forecastTarget(vp) && ` → 目标 ${forecastTarget(vp)?.label}`}
                        </span>
                      </div>

                      <p
                        onClick={() => onSelectEvidence(vp)}
                        className="text-sm font-medium text-slate-900 dark:text-slate-100 cursor-pointer hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                      >
                        {vp.summary}
                      </p>

                      {vp.verificationNote && (
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            事后核验事实：
                          </span>
                          {vp.verificationNote}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {publicEvidenceUrl(vp.verificationEvidenceUrl) && (
                        <a
                          href={vp.verificationEvidenceUrl ?? undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                        >
                          事后佐证
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <button
                        onClick={() => onSelectEvidence(vp)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        原声溯源
                      </button>
                      <button
                        onClick={() =>
                          openSaveToNotebook({
                            itemType: 'viewpoint',
                            viewpointId: vp.id,
                            viewpoint: vp,
                            title: `[${predictionReviewStatus(vp)?.label ?? '复盘记录'}] ${vp.leader.name}：${vp.summary}`,
                            excerpt: `${vp.summary}\n事后复盘：${vp.verificationNote || '无补充说明'}`,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        收藏
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="recent-statements">
            <h2 id="recent-statements" className="text-sm font-semibold">
              {t('近两年言论', 'Statements from the last two years')}
            </h2>
            {recentStatements.length > 0 ? (
              <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {recentStatements.map(viewpoint => (
                  <li key={viewpoint.id}>
                    <button
                      type="button"
                      onClick={() => onSelectEvidence(viewpoint)}
                      className="w-full space-y-1 px-4 py-3 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <span className="block text-slate-500 dark:text-slate-400">
                        <ViewpointDates viewpoint={viewpoint} /> · {viewpoint.sourceCitation || viewpoint.source?.title || viewpoint.domainTag}
                        {viewpoint.source && ` · ${PLATFORM_LABELS[viewpoint.source.platform]}`}
                      </span>
                      <span className="block font-medium">{viewpoint.summary}</span>
                      <ViewpointEvidenceStatus viewpoint={viewpoint} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('库内暂无近两年可核对的本人公开言论。已收录的历史资料可在下方查看。',
                  'No verifiable public statements from this person have been collected for the last two years. See the timeline for archived sources.')}
              </p>
            )}
          </section>

          {/* Section 4: Opinion Evolution Timeline (2023 -> 2024 -> 2026) */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  04. 观点演变时间线（跨年份原话并排对照）
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  按时间正序并排呈现同一话题下的历史原话，由研究者自主研判态度延续或转向，杜绝主观打分。
                </p>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto">
                {evolutionDomains.map((d) => (
                  <button
                    key={d}
                    onClick={() => setEvolutionDomain(d)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      evolutionDomain === d
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {d}
                    <span className="font-mono tabular-nums ml-1 opacity-70">
                      ({profile.evolutionByDomain[d].filter(group => group.year > 0).length}年)
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {activeTimeline.length === 0 ? (
              <div className="p-8 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                暂无该话题的历史演变语料。
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeTimeline.map((bucket) => (
                  <div
                    key={bucket.year}
                    className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
                  >
                    <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {bucket.year ? `${bucket.year} 年` : '刊期与引文待核'}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {bucket.viewpoints.length} 条原话
                      </span>
                    </div>

                    <div className="p-4 space-y-4 divide-y divide-slate-100 dark:divide-slate-800">
                      {bucket.viewpoints.map((vp) => (
                        <div key={vp.id} className="pt-4 first:pt-0 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <span>{VIEWPOINT_TYPE_LABELS[vp.viewpointType]}</span>
                            <span className="font-mono tabular-nums">
                              {vp.sourceDateVerified ? formatDateShort(vp.publishedAt) : '信源待核'}
                            </span>
                          </div>
                          <ViewpointEvidenceStatus viewpoint={vp} />
                          <p className="text-xs font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                            {vp.summary}
                          </p>
                          <blockquote className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded border border-slate-200/70 dark:border-slate-800">
                            “{vp.evidenceQuote}”
                          </blockquote>
                          <button
                            onClick={() => onSelectEvidence(vp)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            查看完整溯源
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
