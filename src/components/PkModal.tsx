import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Check, Copy, Download, ExternalLink, X } from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import { DOMAIN_TAGS } from '../lib/constants.ts';
import {
  formatDateShort,
  formatPkMarkdown,
  HORIZON_LABELS,
  VIEWPOINT_TYPE_LABELS,
} from '../lib/format.ts';
import type {
  LeaderRecord,
  PkComparisonResponse,
  ViewpointRecord,
} from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';

interface PkModalProps {
  open: boolean;
  leaders: LeaderRecord[];
  initialLeaderAId?: string;
  initialLeaderBId?: string;
  initialDomain?: string;
  onClose: () => void;
  onSelectEvidence: (vp: ViewpointRecord) => void;
}

export function PkModal({
  open,
  leaders,
  initialLeaderAId,
  initialLeaderBId,
  initialDomain = 'all',
  onClose,
  onSelectEvidence,
}: PkModalProps) {
  const [leaderAId, setLeaderAId] = useState<string>(initialLeaderAId || '');
  const [leaderBId, setLeaderBId] = useState<string>(initialLeaderBId || '');
  const [domainTag, setDomainTag] = useState<string>(initialDomain);
  const [data, setData] = useState<PkComparisonResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || leaders.length < 2) return;
    const defaultA = initialLeaderAId || leaders[0].id;
    const defaultB =
      initialLeaderBId && initialLeaderBId !== defaultA
        ? initialLeaderBId
        : leaders.find((l) => l.id !== defaultA)?.id || leaders[1].id;
    setLeaderAId(defaultA);
    setLeaderBId(defaultB);
    setDomainTag(initialDomain || 'all');
  }, [open, leaders, initialLeaderAId, initialLeaderBId, initialDomain]);

  useEffect(() => {
    if (!open || !leaderAId || !leaderBId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiGet<PkComparisonResponse>(
      `/api/pk?leaderA=${encodeURIComponent(leaderAId)}&leaderB=${encodeURIComponent(leaderBId)}&domain=${encodeURIComponent(domainTag)}`
    )
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '加载对比失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, leaderAId, leaderBId, domainTag]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSwap = () => {
    setLeaderAId(leaderBId);
    setLeaderBId(leaderAId);
  };

  const handleCopyMarkdown = async () => {
    if (!data) return;
    const md = formatPkMarkdown({
      domainLabel: domainTag === 'all' ? '全赛道' : domainTag,
      leaderAName: data.leaderA.name,
      leaderBName: data.leaderB.name,
      viewpointsA: data.viewpointsA,
      viewpointsB: data.viewpointsB,
    });
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleExportPng = () => {
    if (!data) return;
    const width = 1200;
    const maxItems = Math.max(data.viewpointsA.length, data.viewpointsB.length, 1);
    const height = Math.max(560, 220 + maxItems * 175);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0F131A';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 28px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
    ctx.fillText(
      `听大佬的话 · 双人 PK：${data.leaderA.name} vs ${data.leaderB.name}`,
      48,
      64
    );

    ctx.fillStyle = '#94A3B8';
    ctx.font = '400 15px "JetBrains Mono", "Noto Sans SC", sans-serif';
    ctx.fillText(
      `赛道维度：${domainTag === 'all' ? '全赛道' : domainTag}   ·   生成日期：${new Date().toISOString().slice(0, 10)}`,
      48,
      96
    );

    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(48, 118);
    ctx.lineTo(width - 48, 118);
    ctx.stroke();

    const wrapText = (text: string, x: number, y: number, maxW: number, lineH: number) => {
      let line = '';
      let cy = y;
      for (const ch of text) {
        const test = line + ch;
        if (ctx.measureText(test).width > maxW && line.length > 0) {
          ctx.fillText(line, x, cy);
          line = ch;
          cy += lineH;
        } else {
          line = test;
        }
      }
      if (line) {
        ctx.fillText(line, x, cy);
        cy += lineH;
      }
      return cy;
    };

    const drawColumn = (
      leader: LeaderRecord,
      vps: ViewpointRecord[],
      colX: number,
      colW: number
    ) => {
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '600 20px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
      ctx.fillText(`${leader.name} (${leader.company})`, colX, 158);

      let y = 196;
      if (vps.length === 0) {
        ctx.fillStyle = '#64748B';
        ctx.font = '400 15px "Noto Sans SC", sans-serif';
        ctx.fillText('该赛道暂无已入库观点', colX, y);
        return;
      }

      for (const vp of vps.slice(0, 5)) {
        ctx.fillStyle = '#161B26';
        ctx.fillRect(colX, y - 22, colW, 146);
        ctx.strokeStyle = '#263042';
        ctx.strokeRect(colX, y - 22, colW, 146);

        ctx.fillStyle = '#60A5FA';
        ctx.font = '500 13px "JetBrains Mono", "Noto Sans SC", sans-serif';
        ctx.fillText(
          `${vp.targetYear ? `目标 ${vp.targetYear}` : '无特定年份'} · ${vp.domainTag} · ${formatDateShort(vp.publishedAt)}`,
          colX + 16,
          y + 2
        );

        ctx.fillStyle = '#F1F5F9';
        ctx.font = '600 15px "Noto Sans SC", sans-serif';
        const nextY = wrapText(vp.summary, colX + 16, y + 30, colW - 32, 22);

        ctx.fillStyle = '#94A3B8';
        ctx.font = '400 13px "Noto Sans SC", sans-serif';
        wrapText(
          `前提：${vp.reasoningPremise ?? '无'}`,
          colX + 16,
          Math.min(nextY + 8, y + 86),
          colW - 32,
          19
        );

        y += 164;
      }
    };

    drawColumn(data.leaderA, data.viewpointsA, 48, 536);
    drawColumn(data.leaderB, data.viewpointsB, 616, 536);

    const link = document.createElement('a');
    link.download = `pk-${data.leaderA.name.replace(/\s+/g, '-')}-vs-${data.leaderB.name.replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const renderColumn = (leader: LeaderRecord | undefined, viewpoints: ViewpointRecord[]) => {
    if (!leader) return null;
    return (
      <div className="flex flex-col min-w-0">
        <div className="flex items-center gap-3 pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
          <LeaderAvatar
            name={leader.name}
            avatarUrl={leader.avatarUrl}
            initials={leader.avatarInitials}
            tone={leader.avatarTone}
            size="md"
          />
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {leader.name}
              {leader.nameCn ? ` · ${leader.nameCn}` : ''}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {leader.company} · {leader.title}
            </p>
          </div>
        </div>

        {viewpoints.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
            该大佬在当前赛道暂无已入库观点，可切换“全部赛道”或前往投喂中心补充语料。
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {viewpoints.map((vp) => (
              <article key={vp.id} className="py-3.5 first:pt-0 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono tabular-nums font-medium text-blue-700 dark:text-blue-400">
                      {vp.timeHorizon !== 'none'
                        ? HORIZON_LABELS[vp.timeHorizon]
                        : vp.targetYear
                        ? `目标 ${vp.targetYear}`
                        : '底层信条'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{vp.domainTag}</span>
                    <span aria-hidden="true">·</span>
                    <span>{VIEWPOINT_TYPE_LABELS[vp.viewpointType]}</span>
                  </div>
                  <span className="font-mono tabular-nums shrink-0">
                    {formatDateShort(vp.publishedAt)}
                  </span>
                </div>

                <p className="text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                  {vp.summary}
                </p>

                {vp.reasoningPremise && (
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    <span className="text-slate-800 dark:text-slate-300 font-medium">推演前提：</span>
                    {vp.reasoningPremise}
                  </p>
                )}

                <div className="pt-1">
                  <button
                    onClick={() => onSelectEvidence(vp)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                  >
                    原声溯源
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/45 dark:bg-black/70 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="双人观点 PK 对比"
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              双人观点 PK 对比
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              同赛道并排核对核心结论、推演前提与目标时间节点
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyMarkdown}
              disabled={!data}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? '已复制 Markdown' : '复制 Markdown'}
            </button>
            <button
              onClick={handleExportPng}
              disabled={!data}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              导出对比长图
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="关闭弹窗"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Selector Bar (Two Clean Stacked Rows — Zero Overlap) */}
        <div className="px-6 py-3.5 bg-slate-50/80 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5">
            <select
              value={leaderAId}
              onChange={(e) => setLeaderAId(e.target.value)}
              className="w-full min-w-0 h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#141821] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 truncate"
              aria-label="选择大佬 A"
            >
              {leaders.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.company})
                </option>
              ))}
            </select>

            <button
              onClick={handleSwap}
              className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141821] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0 justify-self-center"
              title="互换两位大佬"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>

            <select
              value={leaderBId}
              onChange={(e) => setLeaderBId(e.target.value)}
              className="w-full min-w-0 h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#141821] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 truncate"
              aria-label="选择大佬 B"
            >
              {leaders.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.company})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pt-2.5 border-t border-slate-200/70 dark:border-slate-800/80">
            <button
              onClick={() => setDomainTag('all')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                domainTag === 'all'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              全部赛道
            </button>
            {DOMAIN_TAGS.map((tag) => (
              <button
                key={tag}
                onClick={() => setDomainTag(tag)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  domainTag === tag
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Comparison Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {error && (
            <div className="p-4 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {[0, 1].map((col) => (
                <div key={col} className="space-y-4 animate-pulse">
                  <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-md w-2/3" />
                  <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-md" />
                  <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-md" />
                </div>
              ))}
            </div>
          ) : data ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:divide-x md:divide-slate-200 dark:md:divide-slate-800">
              <div>{renderColumn(data.leaderA, data.viewpointsA)}</div>
              <div className="md:pl-8">{renderColumn(data.leaderB, data.viewpointsB)}</div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
