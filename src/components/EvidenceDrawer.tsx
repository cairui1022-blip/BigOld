import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  Play,
  Quote,
  Scale,
  UserRound,
  X,
} from 'lucide-react';
import type { ViewpointRecord } from '../types/research.ts';
import {
  extractYouTubeVideoId,
  formatDateShort,
  formatMarkdownCitation,
  formatTimestampSec,
  HORIZON_LABELS,
  PLATFORM_LABELS,
  VIEWPOINT_TYPE_LABELS,
} from '../lib/format.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';

interface EvidenceDrawerProps {
  viewpoint: ViewpointRecord | null;
  onClose: () => void;
  onOpenLeader: (leaderId: string) => void;
  onStartPk: (leaderId: string, domainTag: string) => void;
  onChatWithLeader: (leaderId: string) => void;
}

export function EvidenceDrawer({
  viewpoint,
  onClose,
  onOpenLeader,
  onStartPk,
  onChatWithLeader,
}: EvidenceDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  useEffect(() => {
    setCopied(false);
    setIframeKey((k) => k + 1);
  }, [viewpoint?.id]);

  useEffect(() => {
    if (!viewpoint) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewpoint, onClose]);

  if (!viewpoint) return null;

  const videoId =
    viewpoint.source?.platform === 'youtube'
      ? extractYouTubeVideoId(viewpoint.source.sourceUrl)
      : null;
  const startSec = viewpoint.videoTimestampSec ?? 0;
  const timestampLabel = formatTimestampSec(viewpoint.videoTimestampSec);
  const isExternalHttp =
    viewpoint.source?.sourceUrl &&
    (viewpoint.source.sourceUrl.startsWith('http://') ||
      viewpoint.source.sourceUrl.startsWith('https://'));

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(formatMarkdownCitation(viewpoint));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const renderHighlightedRaw = (rawText: string, quote: string) => {
    const idx = rawText.toLowerCase().indexOf(quote.toLowerCase());
    if (idx === -1) {
      return <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{rawText}</p>;
    }
    const before = rawText.slice(0, idx);
    const match = rawText.slice(idx, idx + quote.length);
    const after = rawText.slice(idx + quote.length);
    return (
      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {before}
        <mark className="bg-amber-200/70 dark:bg-amber-500/25 text-slate-900 dark:text-amber-100 rounded px-0.5">
          {match}
        </mark>
        {after}
      </p>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 dark:bg-black/60 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="原声溯源抽屉"
    >
      <div
        className="w-full max-w-xl h-full bg-white dark:bg-[#11141B] border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <LeaderAvatar
              initials={viewpoint.leader.avatarInitials}
              tone={viewpoint.leader.avatarTone}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onClose();
                    onOpenLeader(viewpoint.leader.id);
                  }}
                  className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:underline truncate"
                >
                  {viewpoint.leader.name}
                  {viewpoint.leader.nameCn ? ` · ${viewpoint.leader.nameCn}` : ''}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {viewpoint.leader.company} · {viewpoint.leader.title}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            aria-label="关闭溯源抽屉"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Unboxed Metadata Row */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {viewpoint.domainTag}
            </span>
            <span aria-hidden="true">·</span>
            <span>{VIEWPOINT_TYPE_LABELS[viewpoint.viewpointType]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400 font-medium">
              {viewpoint.targetYear
                ? `目标年份 ${viewpoint.targetYear} (${HORIZON_LABELS[viewpoint.timeHorizon]})`
                : '无特定年份'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              发布于 {formatDateShort(viewpoint.publishedAt)}
            </span>
          </div>

          {/* Summary & Reasoning Premise */}
          <section className="space-y-2.5">
            <h3 className="text-base font-semibold leading-snug text-slate-900 dark:text-slate-50">
              {viewpoint.summary}
            </h3>
            {viewpoint.reasoningPremise && (
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                <span className="font-medium text-slate-800 dark:text-slate-200">推演前提：</span>
                {viewpoint.reasoningPremise}
              </p>
            )}
          </section>

          {/* Upper Zone: Verbatim Evidence Quote & Translation */}
          <section className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <Quote className="w-3.5 h-3.5" />
                逐字原文证据（Evidence Quote）
              </span>
              {timestampLabel && (
                <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  时间锚点 {timestampLabel}
                </span>
              )}
            </div>

            <blockquote className="text-sm leading-relaxed text-slate-900 dark:text-slate-100 font-medium">
              “{viewpoint.evidenceQuote}”
            </blockquote>

            {viewpoint.evidenceTranslation &&
              viewpoint.evidenceTranslation !== viewpoint.evidenceQuote && (
                <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">中文精准译文</p>
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {viewpoint.evidenceTranslation}
                  </p>
                </div>
              )}
          </section>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? '已复制 Markdown 引用' : '复制 Markdown 引用'}
            </button>

            <button
              onClick={() => {
                onClose();
                onChatWithLeader(viewpoint.leader.id);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              与 TA 对话
            </button>

            <button
              onClick={() => {
                onClose();
                onStartPk(viewpoint.leader.id, viewpoint.domainTag);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Scale className="w-3.5 h-3.5" />
              以此大佬发起 PK
            </button>

            <button
              onClick={() => {
                onClose();
                onOpenLeader(viewpoint.leader.id);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <UserRound className="w-3.5 h-3.5" />
              进入大佬主页
            </button>
          </div>

          {/* Lower Zone: YouTube Timestamp Player OR Source Jump Card */}
          <section className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                原始信源与原声定位
              </h4>
              {viewpoint.source && (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {PLATFORM_LABELS[viewpoint.source.platform]}
                </span>
              )}
            </div>

            {videoId ? (
              <div className="space-y-2.5">
                <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-black">
                  <iframe
                    key={`${videoId}-${startSec}-${iframeKey}`}
                    className="w-full h-full"
                    src={`https://www.youtube.com/embed/${videoId}?start=${startSec}&rel=0`}
                    title={viewpoint.source?.title || 'YouTube 访谈原声'}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-600 dark:text-slate-400 truncate">
                    {viewpoint.source?.title || 'YouTube 访谈原声'}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {timestampLabel && (
                      <button
                        onClick={() => setIframeKey((k) => k + 1)}
                        className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline font-mono tabular-nums whitespace-nowrap"
                      >
                        <Play className="w-3 h-3" />
                        从 {timestampLabel} 播放
                      </button>
                    )}
                    {isExternalHttp && (
                      <a
                        href={`${viewpoint.source!.sourceUrl}${viewpoint.source!.sourceUrl.includes('?') ? '&' : '?'}t=${startSec}s`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                      >
                        原链接
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ) : viewpoint.source ? (
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {viewpoint.source.title || '原始语料全文'}
                    </p>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                      {viewpoint.source.sourceUrl}
                    </p>
                  </div>
                  {isExternalHttp && (
                    <a
                      href={viewpoint.source.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      查看原文
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    语料上下文定位
                  </p>
                  {renderHighlightedRaw(viewpoint.source.rawText, viewpoint.evidenceQuote)}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                该条目暂无绑定的外部原始语料记录。
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
