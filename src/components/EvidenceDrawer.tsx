import React, { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Play,
  Quote,
  RotateCcw,
  Scale,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import type { ViewpointRecord } from '../types/research.ts';
import {
  extractYouTubeVideoId,
  formatDateShort,
  formatMarkdownCitation,
  formatTimestampSec,
  getYouTubeThumbnailUrl,
  HORIZON_LABELS,
  PLATFORM_LABELS,
  VERIFICATION_LABELS,
  VERIFICATION_TEXT_COLORS,
  VIEWPOINT_TYPE_LABELS,
} from '../lib/format.ts';
import { apiPatch } from '../lib/api.ts';
import { compressScreenshotFile } from '../lib/imageUpload.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';
import { LeaderAvatar } from './LeaderAvatar.tsx';

interface EvidenceDrawerProps {
  viewpoint: ViewpointRecord | null;
  onClose: () => void;
  onOpenLeader: (leaderId: string) => void;
  onStartPk: (leaderId: string, domainTag: string) => void;
  onChatWithLeader: (leaderId: string) => void;
  onViewpointUpdated?: (updated: ViewpointRecord) => void;
}

export function EvidenceDrawer({
  viewpoint,
  onClose,
  onOpenLeader,
  onStartPk,
  onChatWithLeader,
  onViewpointUpdated,
}: EvidenceDrawerProps) {
  const { isAdmin } = useAuth();
  const { openSaveToNotebook } = useResearchWorkspace();
  const [copied, setCopied] = useState(false);
  const [copiedQuote, setCopiedQuote] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [mediaMode, setMediaMode] = useState<'snapshot' | 'video'>('snapshot');

  // Inline video screenshot upload / URL persistence state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [savingShot, setSavingShot] = useState(false);
  const [shotError, setShotError] = useState<string | null>(null);
  const [shotNotice, setShotNotice] = useState<string | null>(null);
  const [showUrlEditor, setShowUrlEditor] = useState(false);
  const [shotUrlInput, setShotUrlInput] = useState('');

  useEffect(() => {
    setCopied(false);
    setCopiedQuote(false);
    setIframeKey((k) => k + 1);
    setShotError(null);
    setShotNotice(null);
    setShowUrlEditor(false);
    setShotUrlInput('');
    setMediaMode('snapshot');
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

  const resolvedScreenshotUrl =
    viewpoint.screenshotUrl || (videoId ? getYouTubeThumbnailUrl(videoId) : null);
  const isCustomSnapshot = Boolean(
    viewpoint.screenshotUrl &&
      (!videoId || viewpoint.screenshotUrl !== getYouTubeThumbnailUrl(videoId))
  );
  const verifiedCitation =
    viewpoint.sourceCitation ||
    viewpoint.source?.title ||
    (viewpoint.source ? PLATFORM_LABELS[viewpoint.source.platform] : null);

  const buildVideoExternalUrl = () => {
    if (!viewpoint.source?.sourceUrl) return '';
    const base = viewpoint.source.sourceUrl;
    if (startSec <= 0 || /[?&]t=\d+/.test(base)) return base;
    return `${base}${base.includes('?') ? '&' : '?'}t=${startSec}s`;
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(formatMarkdownCitation(viewpoint));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleCopyVerbatimQuote = async () => {
    try {
      await navigator.clipboard.writeText(viewpoint.evidenceQuote);
      setCopiedQuote(true);
      setTimeout(() => setCopiedQuote(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const persistScreenshot = async (nextUrl: string | null, successLabel: string) => {
    if (!isAdmin) {
      setShotError('保存视频截图需要管理员权限（请在 /admin 独立管理端操作）。');
      return;
    }
    setSavingShot(true);
    setShotError(null);
    setShotNotice(null);
    try {
      const res = await apiPatch<{ viewpoint: ViewpointRecord }>(
        `/api/viewpoints/${viewpoint.id}`,
        { screenshotUrl: nextUrl }
      );
      onViewpointUpdated?.(res.viewpoint);
      setMediaMode('snapshot');
      setShowUrlEditor(false);
      setShotUrlInput('');
      setShotNotice(successLabel);
      setTimeout(() => setShotNotice(null), 2600);
    } catch (err) {
      setShotError(err instanceof Error ? err.message : '保存视频截图失败');
    } finally {
      setSavingShot(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isAdmin) {
      setShotError('上传并保存视频截图需要管理员权限（请在 /admin 独立管理端操作）。');
      return;
    }
    setSavingShot(true);
    setShotError(null);
    try {
      const compressedDataUrl = await compressScreenshotFile(file);
      await persistScreenshot(compressedDataUrl, '视频关键帧截图已持久化存档');
    } catch (err) {
      setShotError(err instanceof Error ? err.message : '处理截图文件失败');
      setSavingShot(false);
    }
  };

  const renderHighlightedRaw = (rawText: string, quote: string) => {
    const idx = rawText.toLowerCase().indexOf(quote.toLowerCase());
    if (idx === -1) {
      return (
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
          {rawText}
        </p>
      );
    }
    const before = rawText.slice(0, idx);
    const match = rawText.slice(idx, idx + quote.length);
    const after = rawText.slice(idx + quote.length);
    return (
      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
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
              name={viewpoint.leader.name}
              avatarUrl={viewpoint.leader.avatarUrl}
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
              {viewpoint.timeHorizon !== 'none'
                ? `${HORIZON_LABELS[viewpoint.timeHorizon]}${viewpoint.targetYear ? ` (${viewpoint.targetYear})` : ''}`
                : '无特定年限'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              发布于 {formatDateShort(viewpoint.publishedAt)}
            </span>
            {viewpoint.verificationStatus !== 'pending' && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-semibold ${VERIFICATION_TEXT_COLORS[viewpoint.verificationStatus]}`}
                >
                  复盘：{VERIFICATION_LABELS[viewpoint.verificationStatus]}
                </span>
              </>
            )}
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

          {/* Objective Track Record Calibration Record */}
          {viewpoint.verificationStatus !== 'pending' && (
            <section className="p-4 rounded-lg bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  预测事后复盘核验
                </span>
                <span
                  className={`font-semibold ${VERIFICATION_TEXT_COLORS[viewpoint.verificationStatus]}`}
                >
                  {VERIFICATION_LABELS[viewpoint.verificationStatus]}
                </span>
              </div>
              {viewpoint.verificationNote && (
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {viewpoint.verificationNote}
                </p>
              )}
              {viewpoint.verificationEvidenceUrl && (
                <a
                  href={viewpoint.verificationEvidenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                >
                  查看事后公开佐证链接
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </section>
          )}

          {/* Upper Zone: Preserved Verbatim Original Copy & Separated Chinese Translation */}
          <section className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                <Quote className="w-3.5 h-3.5" />
                原始文案（原声逐字保留）
              </span>
              <div className="flex items-center gap-3 shrink-0">
                {timestampLabel && (
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    时间锚点 {timestampLabel}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleCopyVerbatimQuote}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  {copiedQuote ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedQuote ? '已复制原文' : '复制原文'}
                </button>
              </div>
            </div>

            <blockquote className="text-sm leading-relaxed text-slate-900 dark:text-slate-100 font-medium select-text">
              “{viewpoint.evidenceQuote}”
            </blockquote>

            {viewpoint.evidenceTranslation &&
              viewpoint.evidenceTranslation.trim() !== viewpoint.evidenceQuote.trim() && (
                <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    中文参考译文
                  </p>
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {viewpoint.evidenceTranslation}
                  </p>
                </div>
              )}

            {verifiedCitation && (
              <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-500 dark:text-slate-400 truncate">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    核验出处：
                  </span>
                  {verifiedCitation}
                </span>
                {isExternalHttp && (
                  <a
                    href={videoId ? buildVideoExternalUrl() : viewpoint.source!.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 font-medium"
                  >
                    直达原始出处
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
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
              onClick={() =>
                openSaveToNotebook({
                  itemType: 'viewpoint',
                  viewpointId: viewpoint.id,
                  viewpoint,
                  title: `${viewpoint.leader.name}：${viewpoint.summary}`,
                  excerpt: `${viewpoint.summary}\n原始文案：“${viewpoint.evidenceQuote}”`,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              收入研报本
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

          {/* Lower Zone: Verified Source Media (Video Keyframe Screenshot + Live Timestamped Video + Verbatim Transcript Context) */}
          <section className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  原始信源与证据存档
                </h4>
                {viewpoint.source && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    · {PLATFORM_LABELS[viewpoint.source.platform]}
                  </span>
                )}
              </div>

              {(videoId || resolvedScreenshotUrl) && (
                <div className="inline-flex items-center gap-1">
                  {videoId && (
                    <div className="inline-flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setMediaMode('snapshot')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                          mediaMode === 'snapshot'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <ImageIcon className="w-3 h-3" />
                        视频截图存档
                      </button>
                      <button
                        type="button"
                        onClick={() => setMediaMode('video')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                          mediaMode === 'video'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <Play className="w-3 h-3" />
                        在线播放原视频
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Video Keyframe Snapshot OR Embedded YouTube Player */}
            {(videoId || resolvedScreenshotUrl) && (
              <div className="space-y-2.5">
                {mediaMode === 'video' && videoId ? (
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
                ) : resolvedScreenshotUrl ? (
                  <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 group">
                    <img
                      src={resolvedScreenshotUrl}
                      alt={`${viewpoint.leader.name} 视频关键帧截图`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] text-white/95">
                      <span className="truncate font-medium">
                        {isCustomSnapshot ? '已存档自定义视频截图' : '已存档视频关键帧截图'}
                        {timestampLabel ? ` · ${timestampLabel}` : ''}
                      </span>
                      {videoId && (
                        <button
                          type="button"
                          onClick={() => setMediaMode('video')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/95 text-slate-900 hover:bg-white text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          {timestampLabel ? `从 ${timestampLabel} 播放` : '播放原视频'}
                        </button>
                      )}
                    </div>
                  </div>
                ) : null}

                {/* Screenshot Archive Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 dark:text-slate-400 truncate max-w-[260px]">
                    {viewpoint.source?.title || '视频原始证据'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {isAdmin && (
                      <>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleFileSelected}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={savingShot}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 font-medium whitespace-nowrap disabled:opacity-40"
                        >
                          {savingShot ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Upload className="w-3 h-3" />
                          )}
                          {isCustomSnapshot ? '更换截图' : '上传自定义截图'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowUrlEditor((v) => !v);
                            setShotUrlInput(viewpoint.screenshotUrl ?? '');
                            setShotError(null);
                          }}
                          className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                        >
                          <Camera className="w-3 h-3" />
                          截图链接
                        </button>

                        {isCustomSnapshot && videoId && (
                          <button
                            type="button"
                            disabled={savingShot}
                            onClick={() =>
                              void persistScreenshot(
                                getYouTubeThumbnailUrl(videoId),
                                '已恢复为官方视频关键帧'
                              )
                            }
                            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                            title="恢复官方视频关键帧"
                          >
                            <RotateCcw className="w-3 h-3" />
                            恢复默认帧
                          </button>
                        )}
                      </>
                    )}

                    {videoId && mediaMode === 'video' && timestampLabel && (
                      <button
                        type="button"
                        onClick={() => setIframeKey((k) => k + 1)}
                        className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline font-mono tabular-nums whitespace-nowrap"
                      >
                        <Play className="w-3 h-3" />
                        重播 {timestampLabel}
                      </button>
                    )}
                  </div>
                </div>

                {/* Optional Paste Screenshot URL Bar */}
                {showUrlEditor && (
                  <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-center gap-2">
                    <input
                      type="url"
                      value={shotUrlInput}
                      onChange={(e) => setShotUrlInput(e.target.value)}
                      placeholder="粘贴视频关键帧图片 HTTPS 链接..."
                      className="flex-1 min-w-0 h-8 px-2.5 text-xs font-mono rounded bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      disabled={savingShot || !shotUrlInput.trim()}
                      onClick={() =>
                        void persistScreenshot(shotUrlInput.trim(), '截图链接已持久化保存')
                      }
                      className="px-3 h-8 text-xs font-medium rounded bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      保存
                    </button>
                  </div>
                )}

                {shotNotice && (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">{shotNotice}</p>
                )}

                {shotError && (
                  <div className="flex items-center justify-between gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-md px-3 py-2">
                    <span>{shotError}</span>
                  </div>
                )}
              </div>
            )}

            {/* Verified Source Card & Full Verbatim Raw Text Context (Always Visible for Both Video & Article/Paper) */}
            {viewpoint.source ? (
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
                      href={videoId ? buildVideoExternalUrl() : viewpoint.source.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      {viewpoint.source.platform === 'paper'
                        ? '阅读原论文'
                        : videoId
                          ? '打开原视频'
                          : '查看原文'}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    {viewpoint.source.platform === 'paper'
                      ? '论文原始文案 / 核心结论定位'
                      : videoId
                        ? '视频原声文字稿 / 原始字幕上下文定位'
                        : '原始文案上下文定位'}
                  </p>
                  {renderHighlightedRaw(viewpoint.source.rawText, viewpoint.evidenceQuote)}
                </div>

                {/* Allow admin attaching a visual evidence screenshot even on non-video sources */}
                {isAdmin && !videoId && !resolvedScreenshotUrl && (
                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      如需留存原文页面或演讲画面截图，可直接上传存档
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileSelected}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={savingShot}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline font-medium whitespace-nowrap shrink-0"
                    >
                      <Upload className="w-3 h-3" />
                      上传证据截图
                    </button>
                  </div>
                )}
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
