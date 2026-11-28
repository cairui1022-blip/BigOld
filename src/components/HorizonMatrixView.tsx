import React, { useEffect, useState } from 'react';
import { RefreshCw, Scale } from 'lucide-react';
import { apiGet, apiPost } from '../lib/api.ts';
import { DOMAIN_TAGS, type MatrixHorizon } from '../lib/constants.ts';
import { HORIZON_LABELS, HORIZON_TARGET_LABELS } from '../lib/format.ts';
import type {
  HorizonMatrixResponse,
  LeaderRecord,
  SynthesisPoint,
  ViewpointRecord,
} from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';

interface HorizonMatrixViewProps {
  leaders: LeaderRecord[];
  allViewpointsMap: Map<string, ViewpointRecord>;
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (leaderId: string) => void;
  onStartPkPair: (leaderAId: string, leaderBId: string, domainTag: string) => void;
}

type HorizonMode = 'long' | 'short';

const LONG_TERM_TABS: Array<{ key: MatrixHorizon; label: string; sub: string }> = [
  { key: '1y', label: '未来 1 年', sub: '2027' },
  { key: '3y', label: '未来 3 年', sub: '2029' },
  { key: '5y', label: '未来 5 年', sub: '2031' },
  { key: '10y', label: '未来 10 年', sub: '2036' },
];

const SHORT_TERM_TABS: Array<{ key: MatrixHorizon; label: string; sub: string }> = [
  { key: '1m', label: '1 个月', sub: '2026.12' },
  { key: '3m', label: '3 个月', sub: '2027 Q1' },
  { key: '6m', label: '6 个月', sub: '2027 Q2' },
  { key: '9m', label: '9 个月', sub: '2027 Q3' },
  { key: '12m', label: '12 个月', sub: '2027 Q4' },
];

export function HorizonMatrixView({
  leaders,
  allViewpointsMap,
  onSelectEvidence,
  onOpenLeader,
  onStartPkPair,
}: HorizonMatrixViewProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<HorizonMode>('long');
  const [horizon, setHorizon] = useState<MatrixHorizon>('3y');
  const [domain, setDomain] = useState<string>('all');
  const [selectedLeaderIds, setSelectedLeaderIds] = useState<string[]>([]);
  const [matrix, setMatrix] = useState<HorizonMatrixResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [synthesizing, setSynthesizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleModeChange = (nextMode: HorizonMode) => {
    setMode(nextMode);
    if (nextMode === 'long' && !LONG_TERM_TABS.some((t) => t.key === horizon)) {
      setHorizon('1y');
    }
    if (nextMode === 'short' && !SHORT_TERM_TABS.some((t) => t.key === horizon)) {
      setHorizon('3m');
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ horizon, domain });
    if (selectedLeaderIds.length > 0) {
      params.set('leaderIds', selectedLeaderIds.join(','));
    }

    apiGet<HorizonMatrixResponse>(`/api/horizon-matrix?${params.toString()}`)
      .then((res) => {
        if (!cancelled) setMatrix(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '加载对比矩阵失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [horizon, domain, selectedLeaderIds]);

  const toggleLeaderFilter = (id: string) => {
    setSelectedLeaderIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 6) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleResynthesize = async () => {
    setSynthesizing(true);
    setError(null);
    try {
      const updated = await apiPost<{
        consensus: SynthesisPoint[];
        divergence: SynthesisPoint[];
        updatedAt: string;
      }>('/api/horizon-synthesis', { timeHorizon: horizon, domainTag: domain });
      setMatrix((prev) =>
        prev
          ? {
              ...prev,
              synthesis: updated,
            }
          : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 研判生成失败');
    } finally {
      setSynthesizing(false);
    }
  };

  const openCitationById = (viewpointId: string) => {
    if (matrix) {
      for (const domainKey of Object.keys(matrix.cells)) {
        for (const lId of Object.keys(matrix.cells[domainKey])) {
          const hit = matrix.cells[domainKey][lId].find((v) => v.id === viewpointId);
          if (hit) {
            onSelectEvidence(hit);
            return;
          }
        }
      }
    }
    const fallback = allViewpointsMap.get(viewpointId);
    if (fallback) {
      onSelectEvidence(fallback);
    }
  };

  const renderSynthesisList = (points: SynthesisPoint[], emptyText: string) => {
    if (points.length === 0) {
      return <p className="text-xs text-slate-500 dark:text-slate-400">{emptyText}</p>;
    }
    return (
      <ol className="space-y-2.5">
        {points.map((pt, idx) => (
          <li key={idx} className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            <span className="font-mono tabular-nums text-slate-400 mr-1.5">
              0{idx + 1}.
            </span>
            <span>{pt.text}</span>
            {pt.citations.length > 0 && (
              <span className="inline-flex flex-wrap items-center gap-1 ml-1.5">
                {pt.citations.map((c, cIdx) => (
                  <button
                    key={`${c.viewpointId}-${cIdx}`}
                    onClick={() => openCitationById(c.viewpointId)}
                    className="font-mono text-[11px] text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                    title={`点击查看 ${c.leaderName} 原声证据`}
                  >
                    [{c.leaderName}]
                  </button>
                ))}
              </span>
            )}
          </li>
        ))}
      </ol>
    );
  };

  const activeTabs = mode === 'long' ? LONG_TERM_TABS : SHORT_TERM_TABS;

  return (
    <div className="space-y-6">
      {/* Header & Dual-Mode Horizon Switcher */}
      <div className="flex flex-col gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {t('年限横向对比矩阵', 'Horizon Comparison Matrix')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {t(
                '覆盖短期节奏（1/3/6/9/12个月）与长期战略（1/3/5/10年），横向对齐产业与科研大佬的核心共识与分歧。',
                'Align short-term catalysts (1/3/6/9/12m) and long-term strategies (1/3/5/10y) across industry & research leaders.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto shrink-0">
            {/* Long-Term vs Short-Term Mode Switcher */}
            <div
              className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
              role="group"
              aria-label={t('长短期视图切换', 'Horizon mode switch')}
            >
              <button
                onClick={() => handleModeChange('long')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'long'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t('长期战略', 'Long-Term')}
              </button>
              <button
                onClick={() => handleModeChange('short')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'short'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t('短期节奏', 'Short-Term')}
              </button>
            </div>

            <button
              onClick={handleResynthesize}
              disabled={synthesizing || loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11141B] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${synthesizing ? 'animate-spin' : ''}`} />
              {synthesizing ? 'AI 研判中...' : 'AI 重新研判'}
            </button>
          </div>
        </div>

        {/* Specific Horizon Sub-Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <div
            className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
            role="tablist"
            aria-label={mode === 'long' ? '长期年限维度' : '短期月度节奏'}
          >
            {activeTabs.map((tab) => (
              <button
                key={tab.key}
                role="tab"
                aria-selected={horizon === tab.key}
                onClick={() => setHorizon(tab.key)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  horizon === tab.key
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
                <span className="font-mono tabular-nums ml-1.5 text-slate-400 dark:text-slate-500">
                  {tab.sub}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Domain Filter & Custom Leader Comparison Picker */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setDomain('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              domain === 'all'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80'
            }`}
          >
            全部赛道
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
              {tag}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-500 dark:text-slate-400 shrink-0 mr-1">
            同屏对比大佬（勾选 2-6 位）：
          </span>
          {leaders.map((l) => {
            const active = selectedLeaderIds.includes(l.id);
            return (
              <button
                key={l.id}
                onClick={() => toggleLeaderFilter(l.id)}
                className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-200 font-medium'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {l.name}
              </button>
            );
          })}
          {selectedLeaderIds.length > 0 && (
            <button
              onClick={() => setSelectedLeaderIds([])}
              className="text-blue-700 dark:text-blue-400 hover:underline px-1.5 py-1 whitespace-nowrap"
            >
              恢复默认
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Top Two-Column AI Synthesis Bar: Consensus vs Divergence */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="p-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              核心共识
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {HORIZON_LABELS[horizon]} · {HORIZON_TARGET_LABELS[horizon]}
            </span>
          </div>
          {loading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-full" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-4/5" />
            </div>
          ) : (
            renderSynthesisList(
              matrix?.synthesis.consensus ?? [],
              '点击右上角「AI 重新研判」实时提炼当前赛道与时间维度的核心共识。'
            )
          )}
        </section>

        <section className="p-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              主要分歧
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-amber-700 dark:text-amber-400">
              点击角标溯源原声或论文
            </span>
          </div>
          {loading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-full" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-4/5" />
            </div>
          ) : (
            renderSynthesisList(
              matrix?.synthesis.divergence ?? [],
              '点击右上角「AI 重新研判」实时识别大佬之间的路线冲突与时间差。'
            )
          )}
        </section>
      </div>

      {/* High-Density Comparison Table */}
      <div className="bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 w-36 sticky left-0 bg-slate-50 dark:bg-[#131720] z-10 border-r border-slate-200 dark:border-slate-800">
                  赛道维度
                </th>
                {matrix?.leaders.map((leader, idx) => (
                  <th
                    key={leader.id}
                    className="py-3.5 px-4 text-xs font-semibold text-slate-900 dark:text-slate-100 min-w-[220px] align-top border-r last:border-r-0 border-slate-200/70 dark:border-slate-800/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => onOpenLeader(leader.id)}
                        className="flex items-center gap-2 text-left group min-w-0"
                      >
                        <LeaderAvatar
                          initials={leader.avatarInitials}
                          tone={leader.avatarTone}
                          name={leader.name}
                          avatarUrl={leader.avatarUrl}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <div className="group-hover:underline truncate">{leader.name}</div>
                          <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400 truncate">
                            {leader.company}
                          </div>
                        </div>
                      </button>

                      {idx > 0 && matrix.leaders[0] && (
                        <button
                          onClick={() =>
                            onStartPkPair(matrix.leaders[0].id, leader.id, domain)
                          }
                          className="p-1.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors shrink-0"
                          title={`对比 ${matrix.leaders[0].name} vs ${leader.name}`}
                        >
                          <Scale className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading ? (
                Array.from({ length: 4 }).map((_, rIdx) => (
                  <tr key={rIdx}>
                    <td className="p-4 border-r border-slate-200 dark:border-slate-800">
                      <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-20 animate-pulse" />
                    </td>
                    {Array.from({ length: 4 }).map((__, cIdx) => (
                      <td key={cIdx} className="p-4">
                        <div className="h-12 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : matrix && matrix.leaders.length > 0 ? (
                matrix.domains.map((domainKey) => (
                  <tr
                    key={domainKey}
                    className="hover:bg-slate-50/40 dark:hover:bg-slate-900/25 transition-colors"
                  >
                    <td className="py-4 px-4 text-xs font-semibold text-slate-800 dark:text-slate-200 align-top sticky left-0 bg-white dark:bg-[#11141B] z-10 border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">
                      {domainKey}
                    </td>

                    {matrix.leaders.map((leader) => {
                      const cellVps = matrix.cells[domainKey]?.[leader.id] ?? [];
                      return (
                        <td
                          key={leader.id}
                          className="py-4 px-4 align-top border-r last:border-r-0 border-slate-200/70 dark:border-slate-800/70"
                        >
                          {cellVps.length === 0 ? (
                            <span className="text-xs text-slate-300 dark:text-slate-700 select-none">
                              —
                            </span>
                          ) : (
                            <div className="space-y-3">
                              {cellVps.map((vp) => (
                                <button
                                  key={vp.id}
                                  onClick={() => onSelectEvidence(vp)}
                                  className="block w-full text-left group space-y-1"
                                >
                                  <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                                    {vp.summary}
                                  </p>
                                  <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
                                    <span>{HORIZON_LABELS[vp.timeHorizon]}</span>
                                    {vp.source?.platform === 'paper' && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-indigo-700 dark:text-indigo-400">
                                          论文
                                        </span>
                                      </>
                                    )}
                                    <span aria-hidden="true">·</span>
                                    <span className="group-hover:text-blue-600 dark:group-hover:text-blue-400">
                                      溯源
                                    </span>
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-slate-500">
                    当前时间维度与筛选条件下暂无已入库观点。
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
