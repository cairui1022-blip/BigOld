import { forecastTarget } from '../lib/forecastTimeline.ts';
import React, { useEffect, useState } from 'react';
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
  formatMarkdownCitation,
  formatTimestampSec,
  PLATFORM_LABELS,
  VIEWPOINT_TYPE_LABELS,
} from '../lib/format.ts';
import { localizeDomain, useLanguage } from '../context/LanguageContext.tsx';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';
import type { LeaderRecord, ViewpointRecord } from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';
import { ViewpointEvidenceStatus } from './ViewpointEvidenceStatus.tsx';
import { publicationDate } from '../lib/publicationWindow.ts';
import { ViewpointDates } from './ViewpointDates.tsx';
import { WeeklyDigestPanel } from './WeeklyDigestPanel.tsx';

interface PulseFeedViewProps {
  leaders: LeaderRecord[];
  onOpenEvidenceById: (id: string) => Promise<void>;
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (leaderId: string) => void;
  onStartPk: (leaderId: string, domainTag: string) => void;
}

export function PulseFeedView({
  leaders,
  onOpenEvidenceById,
  onSelectEvidence,
  onOpenLeader,
  onStartPk,
}: PulseFeedViewProps) {
  const { followedLeaderIds, followedDomains, openSaveToNotebook } = useResearchWorkspace();
  const { lang, t } = useLanguage();
  const [watchlistOnly, setWatchlistOnly] = useState(false);
  const [dateBasis, setDateBasis] = useState<'source' | 'recorded'>('source');
  const [day, setDay] = useState('');
  const [days, setDays] = useState<number | null>(7);
  const [domain, setDomain] = useState<string>('all');
  const [viewpointType, setViewpointType] = useState<string>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [selectedLeaderIds, setSelectedLeaderIds] = useState<string[]>([]);
  const [leaderDropdownOpen, setLeaderDropdownOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [viewpoints, setViewpoints] = useState<ViewpointRecord[]>([]);
  const [verification, setVerification] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [showWatchlistHelp, setShowWatchlistHelp] = useState(false);
  const pageSize = 20;
  const hasWatchlist = followedLeaderIds.length > 0 || followedDomains.length > 0;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
    if (search.trim()) params.set('q', search.trim());
    if (verification !== 'all') params.set('verification', verification);
    if (watchlistOnly) {
      params.set('watchLeaderIds', followedLeaderIds.join(','));
      params.set('watchDomains', followedDomains.join(','));
    }
    if (dateBasis === 'recorded') params.set('dateBasis', dateBasis);
    if (day) params.set('day', day);
    else if (days !== null) params.set('days', String(days));
    if (domain !== 'all') params.set('domain', domain);
    if (viewpointType !== 'all') params.set('type', viewpointType);
    if (platformFilter !== 'all') params.set('platform', platformFilter);
    if (selectedLeaderIds.length > 0) params.set('leaderIds', selectedLeaderIds.join(','));

    const timer = window.setTimeout(() => {
      apiGet<{ viewpoints: ViewpointRecord[]; total: number }>(`/api/viewpoints?${params.toString()}`)
      .then((res) => {
        if (!cancelled) {
          setViewpoints(res.viewpoints);
          setTotal(res.total);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '加载观点流失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    }, search.trim() ? 220 : 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [dateBasis, day, days, domain, viewpointType, platformFilter, selectedLeaderIds, search, verification, page,
    watchlistOnly, followedLeaderIds, followedDomains]);

  const toggleLeader = (id: string) => {
    setPage(1);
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
            {dateBasis === 'recorded' ? t('最近补录', 'Recently Added')
              : !day && days === null ? t('观点历史库', 'Viewpoint Archive') : t('近期异动流', 'Pulse Feed')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {dateBasis === 'recorded'
              ? t('按入库时间查看新发现的观点，发言和刊载日期保留在卡片上。', 'Browse viewpoints by the date they were added. Event and publication dates stay on each card.')
              : t(
                `追踪 ${leaders.length || 35} 位国内外人物的公开表态及论文，按已核对的来源日期筛选。`,
                `Track ${leaders.length || 35} public figures and filter by confirmed source dates.`
              )}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <div className="inline-flex items-center self-start rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900 sm:self-auto"
            role="group" aria-label={t('日期口径', 'Date basis')}>
            {([
              { basis: 'source', label: t('按来源日期', 'Source date') },
              { basis: 'recorded', label: t('最近补录', 'Recently added') },
            ] as const).map(option => (
              <button key={option.basis} type="button" aria-pressed={dateBasis === option.basis}
                onClick={() => {
                  if (option.basis === dateBasis) return;
                  setDateBasis(option.basis);
                  setDay('');
                  setDays(7);
                  setPage(1);
                }}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ${dateBasis === option.basis
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                {option.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
              role="group" aria-label={t('时间范围筛选（北京时间）', 'Time range filter (Beijing time)')}>
              {[
                { label: t('近 7 天', '7 Days'), value: 7 },
                { label: t('近 30 天', '30 Days'), value: 30 },
                { label: t('全部记录', 'All Time'), value: null },
              ].map(option => {
                const selected = !day && days === option.value;
                return (
                  <button key={option.label} type="button" aria-pressed={selected}
                    onClick={() => { setPage(1); setDay(''); setDays(option.value); }}
                    className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ${selected
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                    {option.label}
                  </button>
                );
              })}
            </div>
            <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
              {t('指定日期', 'Exact date')}
              <input type="date" value={day} max={publicationDate(new Date())} onChange={event => {
                setPage(1);
                setDay(event.target.value);
              }} className="h-8 rounded border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
            </label>
          </div>
        </div>
      </div>

      {/* Weekly Consensus-Shift Briefing & Watchlist Config */}
      <WeeklyDigestPanel
        leaders={leaders}
        onOpenEvidenceById={onOpenEvidenceById}
        onSelectEvidence={onSelectEvidence}
        onOpenLeader={onOpenLeader}
      />

      {/* Multi-Dimensional Filter Bar */}
      <div className="space-y-3">
        {/* Domain Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => { setPage(1); setDomain('all'); }}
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
              onClick={() => { setPage(1); setDomain(tag); }}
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
              type="search"
              aria-label="搜索观点"
              value={search}
              onChange={(e) => {
                const query = e.target.value;
                if (dateBasis === 'source' && !day && !search.trim() && query.trim()) setDays(null);
                setPage(1);
                setSearch(query);
              }}
              placeholder={t(
                '检索观点摘要、关键词、原声证据或大佬姓名...',
                'Search summaries, verbatim quotes, keywords or leaders...'
              )}
              className="w-full h-9 pl-9 pr-3 text-xs rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
            />
          </div>

          <select
            value={platformFilter}
            onChange={(e) => { setPage(1); setPlatformFilter(e.target.value); }}
            className="h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/25 shrink-0"
            aria-label={t('按信源类型筛选', 'Filter by source platform')}
          >
            <option value="all">{t('全部信源', 'All Sources')}</option>
            <option value="paper">{t('学术论文 / arXiv', 'Academic Papers / arXiv')}</option>
            <option value="youtube">{t('YouTube 访谈', 'YouTube Interviews')}</option>
            <option value="x">X (Twitter)</option>
            <option value="podcast">{t('播客逐字稿', 'Podcast Transcript')}</option>
            <option value="interview">{t('媒体访谈与现场报道', 'Interview & Event Coverage')}</option>
            <option value="filing">{t('财报与监管披露', 'Earnings & Filings')}</option>
            <option value="manual">{t('手动录入', 'Manual')}</option>
            <option value="news">{t('官方发布 / 股东信', 'Official / Letters')}</option>
          </select>

          <select
            value={viewpointType}
            onChange={(e) => { setPage(1); setViewpointType(e.target.value); }}
            className="h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/25 shrink-0"
            aria-label={t('按观点性质筛选', 'Filter by viewpoint type')}
          >
            <option value="all">{t('全部性质', 'All Types')}</option>
            <option value="prediction">{t('趋势预测', 'Forecasts')}</option>
            <option value="value">{t('底层价值观', 'Core Values')}</option>
            <option value="judgment">{t('现状判断', 'Judgments')}</option>
          </select>

          <button
            aria-pressed={watchlistOnly}
            aria-describedby={showWatchlistHelp && !hasWatchlist ? 'watchlist-help' : undefined}
            onClick={() => {
              if (!hasWatchlist) { setShowWatchlistHelp(true); return; }
              setPage(1);
              setWatchlistOnly(value => !value);
            }}
            className={`h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              watchlistOnly
                ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-[#11141B] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80'
            }`}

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

          <select aria-label="预测复盘状态" value={verification}
            onChange={event => { setPage(1); setVerification(event.target.value); }}
            className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs dark:bg-[#11141B] dark:border-slate-800">
            <option value="all">全部复盘状态</option>
            <option value="pending">暂无复盘结果</option>
            <option value="reviewed">有复盘记录</option>
          </select>
          {showWatchlistHelp && !hasWatchlist && (
            <p id="watchlist-help" role="status" className="text-xs text-slate-600">请先在上方「订阅配置」或人物页添加关注。</p>
          )}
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
                        onClick={() => { setPage(1); setSelectedLeaderIds([]); }}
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
            {loading ? '正在筛选…' : `共 ${total} 条原子观点`}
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
        ) : viewpoints.length === 0 ? (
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
                  setPage(1);
                  setVerification('all');
                  setDay('');
                  setDays(7);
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
          viewpoints.map((vp) => {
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
                      {vp.viewpointType === 'prediction' && (
                        <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                          · {forecastTarget(vp)?.label ?? '期限待确认'}
                        </span>
                      )}
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                      <ViewpointDates viewpoint={vp} showRecorded={dateBasis === 'recorded'} />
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
                      <ViewpointEvidenceStatus viewpoint={vp} />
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
      {total > pageSize && (
        <nav aria-label="观点分页" className="flex items-center justify-center gap-4 text-xs">
          <button type="button" disabled={page === 1 || loading} onClick={() => setPage(value => value - 1)} className="rounded border px-3 py-2 disabled:opacity-40">上一页</button>
          <span aria-live="polite">第 {page} / {Math.ceil(total / pageSize)} 页</span>
          <button type="button" disabled={page * pageSize >= total || loading} onClick={() => setPage(value => value + 1)} className="rounded border px-3 py-2 disabled:opacity-40">下一页</button>
        </nav>
      )}
    </div>
  );
}
