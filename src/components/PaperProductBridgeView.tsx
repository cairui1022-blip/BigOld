import React, { useEffect, useState } from 'react';
import { ArrowRight, BookmarkPlus, BookOpen, ExternalLink, Scale } from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import { BRIDGE_STAGES, DOMAIN_TAGS } from '../lib/constants.ts';
import {
  BRIDGE_STAGE_LABELS,
  formatDateShort,
  HORIZON_LABELS,
} from '../lib/format.ts';
import type {
  BridgeStage,
  PaperProductBridgeRecord,
  ViewpointRecord,
} from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';
import { localizeDomain, useLanguage } from '../context/LanguageContext.tsx';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';

interface PaperProductBridgeViewProps {
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (leaderId: string) => void;
  onStartPkPair: (leaderAId: string, leaderBId: string, domainTag: string) => void;
}

const STAGE_TEXT_TONES: Record<BridgeStage, string> = {
  theoretical: 'text-indigo-700 dark:text-indigo-400',
  prototype: 'text-amber-700 dark:text-amber-400',
  early_capex: 'text-blue-700 dark:text-blue-400',
  mass_deployment: 'text-emerald-700 dark:text-emerald-400',
};

export function PaperProductBridgeView({
  onSelectEvidence,
  onOpenLeader,
  onStartPkPair,
}: PaperProductBridgeViewProps) {
  const { openSaveToNotebook } = useResearchWorkspace();
  const { lang, t } = useLanguage();
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [bridges, setBridges] = useState<PaperProductBridgeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (domainFilter !== 'all') params.set('domain', domainFilter);
    if (stageFilter !== 'all') params.set('stage', stageFilter);

    apiGet<{ bridges: PaperProductBridgeRecord[] }>(
      `/api/paper-product-bridges?${params.toString()}`
    )
      .then((res) => {
        if (!cancelled) setBridges(res.bridges);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '加载科研转化追踪失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [domainFilter, stageFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800 space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          {t('科研论文 → 产业落地联动追踪', 'Lab-to-Market Paper Bridge')}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {t(
            '打通前沿学术论文（arXiv / Nature / Science）与科技/能源 CEO 的资本开支和产品时间表，提前 1–2 年捕捉共识转化拐点。',
            'Connect frontier papers (arXiv / Nature / Science) with CEO CapEx and product roadmaps to spot inflection points 1–2 years early.'
          )}
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          <button
            onClick={() => setStageFilter('all')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              stageFilter === 'all'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t('全部转化阶段', 'All Stages')}
          </button>
          {BRIDGE_STAGES.map((st) => (
            <button
              key={st}
              onClick={() => setStageFilter(st)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                stageFilter === st
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {BRIDGE_STAGE_LABELS[st]}
            </button>
          ))}
        </div>

        <select
          value={domainFilter}
          onChange={(e) => setDomainFilter(e.target.value)}
          className="h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 shrink-0"
          aria-label={t('筛选赛道', 'Filter domain')}
        >
          <option value="all">{t('全部赛道', 'All Domains')}</option>
          {DOMAIN_TAGS.map((d) => (
            <option key={d} value={d}>
              {localizeDomain(d, lang)}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-56 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : bridges.length === 0 ? (
        <div className="py-16 text-center rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          当前筛选条件下暂无科研转化追踪条目，请切换阶段或赛道查看。
        </div>
      ) : (
        <div className="space-y-5">
          {bridges.map((bridge, idx) => {
            const firstIndustry = bridge.industryViewpoints[0];
            return (
              <article
                key={bridge.id}
                className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                {/* Bridge Header Strip */}
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className="font-mono tabular-nums text-slate-400">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                        ·
                      </span>
                      <span className={`font-semibold ${STAGE_TEXT_TONES[bridge.stage]}`}>
                        {BRIDGE_STAGE_LABELS[bridge.stage]}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                        ·
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">{bridge.domainTag}</span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        预计商业转化滞后期约 {bridge.estimatedLagMonths} 个月
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {bridge.themeTitle}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {firstIndustry && (
                      <button
                        onClick={() =>
                          onStartPkPair(
                            bridge.paperViewpoint.leaderId,
                            firstIndustry.leaderId,
                            bridge.domainTag
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        学术 vs 产业 PK
                      </button>
                    )}
                    <button
                      onClick={() =>
                        openSaveToNotebook({
                          itemType: 'bridge',
                          viewpointId: bridge.paperViewpoint.id,
                          viewpoint: bridge.paperViewpoint,
                          title: `科研→产业：${bridge.themeTitle}`,
                          excerpt: `【转化阶段】${BRIDGE_STAGE_LABELS[bridge.stage]}（预计滞后 ${bridge.estimatedLagMonths} 个月）\n【传导机制】${bridge.translationMechanism}\n【商业观测信号】${bridge.commercialSignal}`,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      收入研报本
                    </button>
                  </div>
                </div>

                {/* 3-Column Cross-Layer Conversion Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
                  {/* Left: Academic Paper Anchor */}
                  <div className="lg:col-span-4 p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-indigo-400">
                        <BookOpen className="w-3.5 h-3.5" />
                        学术源头论文
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatDateShort(bridge.paperViewpoint.publishedAt)}
                      </span>
                    </div>

                    <button
                      onClick={() => onOpenLeader(bridge.paperViewpoint.leaderId)}
                      className="flex items-center gap-2.5 text-left group"
                    >
                      <LeaderAvatar
                        name={bridge.paperViewpoint.leader.name}
                        avatarUrl={bridge.paperViewpoint.leader.avatarUrl}
                        initials={bridge.paperViewpoint.leader.avatarInitials}
                        tone={bridge.paperViewpoint.leader.avatarTone}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:underline truncate">
                          {bridge.paperViewpoint.leader.name}
                          {bridge.paperViewpoint.leader.nameCn
                            ? ` · ${bridge.paperViewpoint.leader.nameCn}`
                            : ''}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {bridge.paperViewpoint.leader.company}
                        </p>
                      </div>
                    </button>

                    {bridge.paperViewpoint.source?.title && (
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 leading-snug">
                        {bridge.paperViewpoint.source.title}
                      </p>
                    )}

                    <p className="text-xs leading-relaxed font-medium text-slate-800 dark:text-slate-200">
                      {bridge.paperViewpoint.summary}
                    </p>

                    <button
                      onClick={() => onSelectEvidence(bridge.paperViewpoint)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      打开论文原文证据
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Middle: Translation Mechanism & Commercial Milestone */}
                  <div className="lg:col-span-4 p-5 bg-slate-50/50 dark:bg-slate-900/35 space-y-4">
                    <div className="space-y-1.5">
                      <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                        产业传导机制
                      </h3>
                      <p className="text-xs leading-6 text-slate-700 dark:text-slate-300">
                        {bridge.translationMechanism}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-1.5">
                      <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        商业化验证卡点与观测信号
                      </h3>
                      <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
                        {bridge.commercialSignal}
                      </p>
                    </div>
                  </div>

                  {/* Right: Linked Industry CEO CapEx / Roadmap Viewpoints */}
                  <div className="lg:col-span-4 p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        产业 CEO 资本开支与落地时间表
                      </span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {bridge.industryViewpoints.length} 位呼应
                      </span>
                    </div>

                    <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                      {bridge.industryViewpoints.map((vp) => (
                        <div key={vp.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <button
                              onClick={() => onOpenLeader(vp.leaderId)}
                              className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100 hover:underline min-w-0"
                            >
                              <LeaderAvatar
                                name={vp.leader.name}
                                avatarUrl={vp.leader.avatarUrl}
                                initials={vp.leader.avatarInitials}
                                tone={vp.leader.avatarTone}
                                size="xs"
                              />
                              <span className="truncate">{vp.leader.name}</span>
                              <span className="text-[11px] text-slate-400 truncate">
                                {vp.leader.company}
                              </span>
                            </button>
                            <span className="text-[11px] font-mono tabular-nums text-blue-700 dark:text-blue-400 shrink-0">
                              {vp.timeHorizon !== 'none'
                                ? HORIZON_LABELS[vp.timeHorizon]
                                : vp.targetYear
                                  ? `${vp.targetYear}`
                                  : '长期'}
                            </span>
                          </div>

                          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                            {vp.summary}
                          </p>

                          <button
                            onClick={() => onSelectEvidence(vp)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-blue-700 dark:hover:text-blue-400"
                          >
                            原声溯源
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
