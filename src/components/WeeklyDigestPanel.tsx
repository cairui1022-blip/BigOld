import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  Star,
} from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import { DOMAIN_TAGS, type DomainTag } from '../lib/constants.ts';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';
import type {
  LeaderRecord,
  ViewpointRecord,
  WeeklyDigestResponse,
} from '../types/research.ts';

interface WeeklyDigestPanelProps {
  leaders: LeaderRecord[];
  onOpenEvidenceById: (id: string) => Promise<void>;
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (leaderId: string) => void;
}

const PAGE_SIZE = 12;

function DigestRows({ label, total, loadPage, onSelectEvidence }: {
  label: string;
  total: number;
  loadPage: (offset: number) => Promise<ViewpointRecord[]>;
  onSelectEvidence: (viewpoint: ViewpointRecord) => void;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<ViewpointRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadMore() {
    setLoading(true);
    setError('');
    try {
      const page = await loadPage(rows.length);
      if (page.length === 0 && rows.length < total) {
        setError('列表已更新，请重新打开本期简报。');
      } else {
        setRows(previous => [...previous, ...page]);
      }
    } catch {
      setError('加载材料失败，请重试。');
    } finally {
      setLoading(false);
    }
  }

  return (
    <details className="px-5 py-3 text-xs" onToggle={event => {
      const visible = event.currentTarget.open;
      setOpen(visible);
      if (visible && total > 0 && rows.length === 0 && !loading && !error) void loadMore();
    }}>
      <summary className="cursor-pointer font-semibold">{label} · {total} 条</summary>
      {open && (
        <div className="mt-2">
          {total === 0 && <p className="text-slate-500">本期没有匹配材料</p>}
          {rows.map(v => <button type="button" key={v.id} onClick={() => onSelectEvidence(v)}
            className="my-2 block text-left hover:underline">{v.sourcePublishedDate} · {v.leader.name} · {v.summary}</button>)}
          {error && <p role="alert" className="mb-2 text-red-700">{error}</p>}
          {rows.length < total && <button type="button" disabled={loading} onClick={() => void loadMore()}
            className="text-blue-700 hover:underline dark:text-blue-400">{loading ? '正在加载…' : '加载更多'}</button>}
        </div>
      )}
    </details>
  );
}

export function WeeklyDigestPanel({
  leaders,
  onOpenEvidenceById,
  onSelectEvidence,
  onOpenLeader,
}: WeeklyDigestPanelProps) {
  const {
    followedLeaderIds,
    followedDomains,
    toggleLeaderFollow,
    toggleDomainFollow,
  } = useResearchWorkspace();

  const [expanded, setExpanded] = useState(false);
  const [editingWatchlist, setEditingWatchlist] = useState(false);
  const [digest, setDigest] = useState<WeeklyDigestResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buildQuery = (withAi = false, archiveLimit = 0, archiveOffset = 0, archiveAsOf?: string) => {
    const params = new URLSearchParams();
    if (followedLeaderIds.length > 0) params.set('leaderIds', followedLeaderIds.join(','));
    if (followedDomains.length > 0) params.set('domains', followedDomains.join(','));
    params.set('archiveLimit', String(archiveLimit));
    params.set('archiveOffset', String(archiveOffset));
    if (archiveAsOf) params.set('archiveAsOf', archiveAsOf);
    if (withAi) params.set('withAi', '1');
    return params.toString();
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setDigest(null);
    setError(null);
    apiGet<WeeklyDigestResponse>(`/api/digest/weekly?${buildQuery(false)}`)
      .then((res) => {
        if (!cancelled) setDigest(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '加载每周公开发言简报失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [followedLeaderIds.join(','), followedDomains.join(',')]);

  const handleGenerateAiSummary = async () => {
    setAiLoading(true);
    setError(null);
    try {
      const res = await apiGet<WeeklyDigestResponse>(`/api/digest/weekly?${buildQuery(true)}`);
      setDigest(res);
      setExpanded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 周报摘要生成失败');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <section className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden">
      {/* Compact Always-Visible Briefing Header Bar */}
      <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-x-2 text-xs">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              我的研究周报
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              {digest?.scopeSummary ?? '全部人物与赛道'}
            </span>
            {digest && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400">
                  {new Date(digest.windowStart).toLocaleDateString('zh-CN', { timeZone: digest.timeZone })} 至 {new Date(digest.generatedAt).toLocaleDateString('zh-CN', { timeZone: digest.timeZone })}（北京时间）
                </span>
              </>
            )}
          </div>
          {digest && (
            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
              {digest.headline}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              setEditingWatchlist((v) => !v);
              setExpanded(true);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
              editingWatchlist
                ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            订阅配置
            {(followedLeaderIds.length > 0 || followedDomains.length > 0) && (
              <span className="font-mono tabular-nums">
                ({followedLeaderIds.length + followedDomains.length})
              </span>
            )}
          </button>

          {digest?.aiAvailable && digest.watchlistHighlights.length > 0 && <button
            onClick={() => void handleGenerateAiSummary()}
            disabled={aiLoading}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap"
          >
            {aiLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {aiLoading ? '生成中...' : 'AI 生成周报摘要'}
          </button>}

          <button
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {expanded ? '收起简报' : '展开简报'}
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Watchlist Config & Digest Content */}
      {expanded && (
        <div className="border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
          {error && (
            <div className="px-5 py-3 text-xs text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/30">
              {error}
            </div>
          )}

          {/* Inline Watchlist Subscription Drawer */}
          {editingWatchlist && (
            <div className="px-5 py-4 bg-slate-50/80 dark:bg-slate-900/60 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  我的订阅偏好（勾选后，简报与「仅看关注」流将实时联动）
                </span>
                <button
                  onClick={() => setEditingWatchlist(false)}
                  className="text-xs text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  完成配置
                </button>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  重点赛道（建议选 2 个）
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {DOMAIN_TAGS.map((d: DomainTag) => {
                    const active = followedDomains.includes(d);
                    return (
                      <button
                        key={d}
                        onClick={() => void toggleDomainFollow(d)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                          active
                            ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-400'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  重点跟踪大佬（建议选 3–5 位）
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {leaders.map((l) => {
                    const active = followedLeaderIds.includes(l.id);
                    return (
                      <button
                        key={l.id}
                        onClick={() => void toggleLeaderFollow(l.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                          active
                            ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-medium'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                        }`}
                      >
                        <Star
                          className={`w-3 h-3 ${active ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`}
                        />
                        {l.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {digest && (
            <>
              <div className="space-y-1.5 bg-blue-50/40 px-5 py-4 dark:bg-blue-950/20">
                <p className="text-xs font-semibold text-blue-800 dark:text-blue-300">
                  {digest.aiExecutiveSummary ? 'AI 周报摘要' : '本期概要'}
                </p>
                <p className="whitespace-pre-line text-xs leading-6 text-slate-800 dark:text-slate-200">
                  {digest.aiExecutiveSummary || digest.basicSummary}
                </p>
              </div>
              <DigestRows key={`recent-${digest.generatedAt}`} label="本期发言"
                total={digest.watchlistHighlights.length}
                loadPage={async offset => digest.watchlistHighlights.slice(offset, offset + PAGE_SIZE)}
                onSelectEvidence={onSelectEvidence} />
              <DigestRows key={`archive-${digest.generatedAt}`} label="本周补录的历史材料"
                total={digest.backfilledTotal}
                loadPage={async offset => (await apiGet<WeeklyDigestResponse>(
                  `/api/digest/weekly?${buildQuery(false, PAGE_SIZE, offset, digest.generatedAt)}`
                )).backfilled}
                onSelectEvidence={onSelectEvidence} />
            </>
          )}

          {loading && !digest ? (
            <div className="p-6 text-center text-xs text-slate-400">正在生成本周公开发言简报…</div>
          ) : digest ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    多人关注
                  </h3>
                  <span className="font-mono tabular-nums text-slate-400">
                    {digest.convergenceSignals.length} 项
                  </span>
                </div>

                {digest.convergenceSignals.length === 0 ? (
                  <p className="text-xs text-slate-500">本周暂无多位人物发言的赛道。</p>
                ) : (
                  <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {digest.convergenceSignals.map((sig, i) => (
                      <div key={i} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {sig.signalTitle}
                        </p>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {sig.detail}
                        </p>
                        <div className="flex flex-wrap gap-x-3 gap-y-1">
                          {sig.viewpointIds.map((id, index) => (
                            <button key={id} type="button"
                              className="text-[11px] text-blue-700 hover:underline dark:text-blue-400"
                              onClick={() => void onOpenEvidenceById(id).catch(() => setError('加载引文失败'))}>
                              {sig.leaders[index]} · 原声
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    历史发言对照
                  </h3>
                  <span className="font-mono tabular-nums text-slate-400">
                    {digest.attitudeShifts.length} 条
                  </span>
                </div>

                {digest.attitudeShifts.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    所选范围暂无跨年份同赛道对照条目。
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {digest.attitudeShifts.map((shift, i) => {
                      return (
                        <div key={i} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <button
                              onClick={() => onOpenLeader(shift.leaderId)}
                              className="font-semibold text-slate-900 dark:text-slate-100 hover:underline"
                            >
                              {shift.leaderName} · {shift.domainTag}
                            </button>
                            <span className="font-mono tabular-nums text-[11px] text-amber-700 dark:text-amber-400">
                              {shift.earlierYear} → {shift.laterYear}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                            早期：{shift.earlierSummary}
                          </p>
                          <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                            最新：{shift.laterSummary}
                          </p>
                          <button className="mr-4 text-xs text-blue-700" onClick={() => void onOpenEvidenceById(shift.earlierViewpointId).catch(() => setError('加载引文失败'))}>
                            查看早期原声证据
                          </button>
                            <button
                              onClick={() => void onOpenEvidenceById(shift.viewpointId).catch(() => setError('加载引文失败'))}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              查看最新原声证据
                              <ExternalLink className="w-3 h-3" />
                            </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
