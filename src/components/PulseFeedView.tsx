import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  Copy,
  FileSearch,
  Scale,
  Search,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import { DOMAIN_TAGS } from '../lib/constants.ts';
import {
  formatDateShort,
  formatMarkdownCitation,
  formatTimestampSec,
  HORIZON_LABELS,
  PLATFORM_LABELS,
  VERIFICATION_LABELS,
  VERIFICATION_TEXT_COLORS,
  VIEWPOINT_TYPE_LABELS,
} from '../lib/format.ts';
import { localizeDomain, useLanguage } from '../context/LanguageContext.tsx';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';
import type { LeaderRecord, ViewpointRecord } from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';
import { WeeklyDigestPanel } from './WeeklyDigestPanel.tsx';

interface PulseFeedViewProps {
  leaders: LeaderRecord[];
  allViewpointsMap: Map<string, ViewpointRecord>;
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (leaderId: string) => void;
  onStartPk: (leaderId: string, domainTag: string) => void;
}

export function PulseFeedView({
  leaders,
  allViewpointsMap,
  onSelectEvidence,
  onOpenLeader,
  onStartPk,
}: PulseFeedViewProps) {
  const { followedLeaderIds, followedDomains, openSaveToNotebook } = useResearchWorkspace();
  const { lang, t } = useLanguage();
  const [watchlistOnly, setWatchlistOnly] = useState(false);
  const [days, setDays] = useState<number | null>(30);
  const [domain, setDomain] = useState<string>('all');
  const [viewpointType, setViewpointType] = useState<string>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [selectedLeaderIds, setSelectedLeaderIds] = useState<string[]>([]);
  const [leaderDropdownOpen, setLeaderDropdownOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [viewpoints, setViewpoints] = useState<ViewpointRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (days !== null) params.set('days', String(days));
    if (domain !== 'all') params.set('domain', domain);
    if (viewpointType !== 'all') params.set('type', viewpointType);
    if (platformFilter !== 'all') params.set('platform', platformFilter);
    if (selectedLeaderIds.length > 0) params.set('leaderIds', selectedLeaderIds.join(','));

    apiGet<{ viewpoints: ViewpointRecord[] }>(`/api/viewpoints?${params.toString()}`)
      .then((res) => {
        if (!cancelled) setViewpoints(res.viewpoints);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '加载观点流失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [days, domain, viewpointType, platformFilter, selectedLeaderIds]);

  const hasWatchlist = followedLeaderIds.length > 0 || followedDomains.length > 0;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return viewpoints.filter((v) => {
      if (watchlistOnly && hasWatchlist) {
        const matchLeader = followedLeaderIds.includes(v.leader.id);
        const matchDomain = followedDomains.includes(v.domainTag);
        if (!matchLeader && !matchDomain) return false;
      }
      if (!q) return true;
      return (
        v.summary.toLowerCase().includes(q) ||
        v.evidenceQuote.toLowerCase().includes(q) ||
        (v.reasoningPremise ?? '').toLowerCase().includes(q) ||
        v.leader.name.toLowerCase().includes(q) ||
        (v.leader.nameCn ?? '').toLowerCase().includes(q) ||
        v.leader.company.toLowerCase().includes(q)
      );
    });
  }, [viewpoints, search, watchlistOnly, hasWatchlist, followedLeaderIds, followedDomains]);

  const toggleLeader = (id: string) => {
    setSelectedLeaderIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopy = async (vp: ViewpointRecord) => {
    try {
      await navigator.clipboard.writeText(formatMarkdownCitation(vp));
      setCopiedId(vp.id);
      setTimeout(() => setCopiedId((cur) => (cur === vp.id ? null : cur)), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Intro Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {t('近期异动流', 'Pulse Feed')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t(
              `追踪国内外 ${leaders.length || 35} 位科技、能源、制造、金融与前沿科研领袖最新公开表态及核心论文，每条判断均绑定逐字证据。`,
              `Track ${leaders.length || 35} global & China leaders across AI, energy, EVs, finance, internet & academia — every viewpoint verified with verbatim primary evidence.`
            )}
          </p>
        </div>

        {/* Time Range Segmented Control */}
        <div
          className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 self-start sm:self-auto shrink-0"
          role="group"
          aria-label={t('时间范围筛选', 'Time range filter')}
        >
          {[
            { label: t('近 7 天', '7 Days'), value: 7 },
            { label: t('近 30 天', '30 Days'), value: 30 },
            { label: t('全部记录', 'All Time'), value: null },
          ].map((opt) => (
            <button
              key={opt.label}
              onClick={() => setDays(opt.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                days === opt.value
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Weekly Consensus-Shift Briefing & Watchlist Config */}
      <WeeklyDigestPanel
        leaders={leaders}
        allViewpointsMap={allViewpointsMap}
        onSelectEvidence={onSelectEvidence}
        onOpenLeader={onOpenLeader}
      />

      {/* Multi-Dimensional Filter Bar */}
      <div className="space-y-3">
        {/* Domain Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setDomain('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              domain === 'all'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80'
            }`}
          >
            {t('全部维度', 'All Domains')}
          </button>
          {DOMAIN_TAGS.map((tag) => (
            <button
              key={tag}
              onClick={() => setDomain(tag)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                domain === tag
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80'
              }`}
            >
              {localizeDomain(tag, lang)}
            </button>
          ))}
        </div>

        {/* Search + Leader Multi-Select + Viewpoint Type */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(
                '检索观点摘要、关键词、原声证据或大佬姓名...',
                'Search summaries, verbatim quotes, keywords or leaders...'
              )}
              className="w-full h-9 pl-9 pr-3 text-xs rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
            />
          </div>

          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/25 shrink-0"
            aria-label={t('按信源类型筛选', 'Filter by source platform')}
          >
            <option value="all">{t('全部信源', 'All Sources')}</option>
            <option value="paper">{t('学术论文 / arXiv', 'Academic Papers / arXiv')}</option>
            <option value="youtube">{t('YouTube 访谈', 'YouTube Interviews')}</option>
            <option value="x">X (Twitter)</option>
            <option value="news">{t('官方发布 / 股东信', 'Official / Letters')}</option>
          </select>

          <select
            value={viewpointType}
            onChange={(e) => setViewpointType(e.target.value)}
            className="h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/25 shrink-0"
            aria-label={t('按观点性质筛选', 'Filter by viewpoint type')}
          >
            <option value="all">{t('全部性质', 'All Types')}</option>
            <option value="prediction">{t('趋势预测', 'Forecasts')}</option>
            <option value="value">{t('底层价值观', 'Core Values')}</option>
            <option value="judgment">{t('现状判断', 'Judgments')}</option>
          </select>

          <button
            onClick={() => setWatchlistOnly((w) => !w)}
            className={`h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              watchlistOnly
                ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-[#11141B] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80'
            }`}
            title={
              hasWatchlist
                ? t('仅展示已关注大佬或赛道的观点', 'Show followed leaders/domains only')
                : t('请先在上方简报「订阅配置」或大佬主页关注人物', 'Follow leaders or domains first')
            }
          >
            <Star
              className={`w-3.5 h-3.5 ${
                watchlistOnly ? 'fill-amber-500 text-amber-500' : 'text-slate-400'
              }`}
            />
            {t('仅看关注', 'Watchlist')}
            {hasWatchlist && (
              <span className="font-mono tabular-nums text-[11px] opacity-80">
                ({followedLeaderIds.length + followedDomains.length})
              </span>
            )}
          </button>

          {/* Leader Multi-Select Popover */}
          <div className="relative shrink-0">
            <button
              onClick={() => setLeaderDropdownOpen((o) => !o)}
              className="h-9 px-3 inline-flex items-center gap-2 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              {selectedLeaderIds.length > 0
                ? `已选 ${selectedLeaderIds.length} 位大佬`
                : '筛选大佬（多选）'}
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {leaderDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setLeaderDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-1.5 w-72 max-h-80 overflow-y-auto z-30 bg-white dark:bg-[#141821] border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg p-2 space-y-1">
                  <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      勾选需要追踪的人物
                    </span>
                    {selectedLeaderIds.length > 0 && (
                      <button
                        onClick={() => setSelectedLeaderIds([])}
                        className="text-[11px] text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        清空
                      </button>
                    )}
                  </div>
                  {leaders.map((leader) => {
                    const checked = selectedLeaderIds.includes(leader.id);
                    return (
                      <button
                        key={leader.id}
                        onClick={() => toggleLeader(leader.id)}
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-left text-xs transition-colors ${
                          checked
                            ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-100'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <LeaderAvatar
                            initials={leader.avatarInitials}
                            tone={leader.avatarTone}
                            name={leader.name}
                            avatarUrl={leader.avatarUrl}
                            size="xs"
                          />
                          <span className="truncate font-medium">{leader.name}</span>
                          <span className="text-[11px] text-slate-400 truncate">
                            {leader.company}
                          </span>
                        </div>
                        {checked && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 ml-auto">
            共 {filtered.length} 条原子观点
          </span>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* High-Density Feed List */}
      <div className="bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
        {loading ? (
          Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="p-5 space-y-3 animate-pulse">
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/3" />
              <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded w-4/5" />
              <div className="h-3.5 bg-slate-100 dark:bg-slate-800 rounded w-2/3" />
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('当前筛选条件下暂无符合条件的观点记录', 'No matching viewpoints under current filters')}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(
                '你可以放宽时间范围至「近 30 天 / 全部记录」或清空关键词筛选。',
                'Try broadening the time range to Last 30 Days / All Time or clearing filters.'
              )}
            </p>
            <div className="pt-2 flex items-center justify-center gap-2.5">
              <button
                onClick={() => {
                  setDays(null);
                  setDomain('all');
                  setViewpointType('all');
                  setPlatformFilter('all');
                  setSelectedLeaderIds([]);
                  setWatchlistOnly(false);
                  setSearch('');
                }}
                className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {t('重置筛选', 'Reset Filters')}
              </button>
            </div>
          </div>
        ) : (
          filtered.map((vp) => {
            const ts = formatTimestampSec(vp.videoTimestampSec);
            return (
              <article
                key={vp.id}
                className="px-5 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-900/50 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0 flex-1">
                    {/* Leader & Unboxed Metadata Line */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <button
                        onClick={() => onOpenLeader(vp.leader.id)}
                        className="inline-flex items-center gap-2 group"
                      >
                        <LeaderAvatar
                          initials={vp.leader.avatarInitials}
                          tone={vp.leader.avatarTone}
                          name={vp.leader.name}
                          avatarUrl={vp.leader.avatarUrl}
                          size="xs"
                        />
                        <span className="font-semibold text-slate-900 dark:text-slate-100 group-hover:underline">
                          {vp.leader.name}
                        </span>
                      </button>
                      <span className="text-slate-500 dark:text-slate-400">
                        {vp.leader.company}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                        /
                      </span>
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {localizeDomain(vp.domainTag, lang)}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">
                        {VIEWPOINT_TYPE_LABELS[vp.viewpointType]}
                      </span>
                      {vp.timeHorizon !== 'none' && (
                        <>
                          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                            {HORIZON_LABELS[vp.timeHorizon]}
                            {vp.targetYear ? ` (${vp.targetYear})` : ''}
                          </span>
                        </>
                      )}
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {formatDateShort(vp.publishedAt)}
                      </span>
                      {vp.source && (
                        <>
                          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={`font-mono tabular-nums ${
                              vp.source.platform === 'paper'
                                ? 'text-indigo-700 dark:text-indigo-400 font-medium'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {PLATFORM_LABELS[vp.source.platform]}
                            {ts ? ` ${ts}` : ''}
                          </span>
                        </>
                      )}
                      {vp.verificationStatus !== 'pending' && (
                        <>
                          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={`font-medium ${VERIFICATION_TEXT_COLORS[vp.verificationStatus]}`}
                            title={vp.verificationNote ?? undefined}
                          >
                            复盘：{VERIFICATION_LABELS[vp.verificationStatus]}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Core 50-char Chinese Summary */}
                    <h2
                      onClick={() => onSelectEvidence(vp)}
                      className="text-[15px] font-medium leading-relaxed text-slate-900 dark:text-slate-50 cursor-pointer hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                    >
                      {vp.summary}
                    </h2>

                    {/* Reasoning Premise */}
                    {vp.reasoningPremise && (
                      <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        推演前提：{vp.reasoningPremise}
                      </p>
                    )}

                    {/* Optional Factual Track Record Note */}
                    {vp.verificationStatus !== 'pending' && vp.verificationNote && (
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        <span
                          className={`font-medium ${VERIFICATION_TEXT_COLORS[vp.verificationStatus]}`}
                        >
                          [{VERIFICATION_LABELS[vp.verificationStatus]}]
                        </span>{' '}
                        {vp.verificationNote}
                      </p>
                    )}
                  </div>

                  {/* Action Controls */}
                  <div className="flex items-center gap-1.5 shrink-0 lg:pt-1">
                    <button
                      onClick={() => onSelectEvidence(vp)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      <FileSearch className="w-3.5 h-3.5" />
                      原声溯源
                    </button>
                    <button
                      onClick={() =>
                        openSaveToNotebook({
                          itemType: 'viewpoint',
                          viewpointId: vp.id,
                          viewpoint: vp,
                          title: `${vp.leader.name}：${vp.summary}`,
                          excerpt: `${vp.summary}\n原声证据：“${vp.evidenceQuote}”`,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                      title="收入个人研报本"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      收藏
                    </button>
                    <button
                      onClick={() => handleCopy(vp)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                      title="一键复制 Markdown 引用"
                    >
                      {copiedId === vp.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedId === vp.id ? '已复制' : '引用'}
                    </button>
                    <button
                      onClick={() => onStartPk(vp.leader.id, vp.domainTag)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                      title="以此大佬发起双人 PK"
                    >
                      <Scale className="w-3.5 h-3.5" />
                      PK
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
