import { describeViewpointDates } from './viewpointDates.ts';
import type {
  BridgeStage,
  NotebookItemType,
  PlatformType,
  ResearchNotebookRecord,
  TimeHorizon,
  VerificationStatus,
  ViewpointRecord,
  ViewpointType,
} from '../types/research.ts';
import { manualPublicSourceUrl, publicEvidenceUrl } from './sourceEvidence.ts';
import { publicationDate } from './publicationWindow.ts';
import { forecastProgress, forecastTarget } from './forecastTimeline.ts';

export const VIEWPOINT_TYPE_LABELS: Record<ViewpointType, string> = {
  prediction: '趋势预测',
  value: '底层价值观',
  judgment: '现状判断',
};

export const HORIZON_LABELS: Record<TimeHorizon, string> = {
  '1m': '未来 1 个月',
  '3m': '未来 3 个月',
  '6m': '未来 6 个月',
  '9m': '未来 9 个月',
  '12m': '未来 12 个月',
  '1y': '未来 1 年',
  '3y': '未来 3 年',
  '5y': '未来 5 年',
  '10y': '未来 10 年',
  none: '无特定年限',
};

export function hasReviewEvidence(v: Pick<ViewpointRecord, 'verificationNote' | 'verificationEvidenceUrl'>) {
  return Boolean(v.verificationNote?.trim() && publicEvidenceUrl(v.verificationEvidenceUrl));
}

export function predictionReviewStatus(v: ViewpointRecord, today = new Date()) {
  if (v.viewpointType !== 'prediction') return null;
  const asOf = publicationDate(today);
  const waitingTone = 'text-amber-800 dark:text-amber-300';
  if (!v.sourceDateVerified || !manualPublicSourceUrl(v.source?.sourceUrl)) {
    return { label: '原话或发言日待核', tone: waitingTone, due: false };
  }
  const target = forecastTarget(v);
  if (!target) return { label: '期限未明确', tone: VERIFICATION_TEXT_COLORS.pending, due: false };
  const review = forecastProgress(v, asOf);
  if (review) return { label: review.label, tone: VERIFICATION_TEXT_COLORS[v.verificationStatus], due: false };
  const due = target.endsOn < asOf;
  return due
    ? { label: '已到期 · 结果待核', tone: waitingTone, due: true }
    : { label: '结果待核', tone: VERIFICATION_TEXT_COLORS.pending, due: false };
}

export function isReviewDue(v: ViewpointRecord, today = new Date()) {
  return predictionReviewStatus(v, today)?.due ?? false;
}

export const PLATFORM_LABELS: Record<PlatformType, string> = {
  youtube: 'YouTube 访谈',
  podcast: '播客逐字稿',
  interview: '媒体访谈与现场报道',
  filing: '财报与监管披露',
  x: 'X (Twitter)',
  social: '公开社交媒体',
  paper: '学术论文 / arXiv',
  news: '官方发布与公开信',
  manual: '手动投喂',
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  pending: '尚无复盘结果',
  fulfilled: '已兑现',
  partially_met: '部分兑现',
  delayed: '进度延期',
  falsified: '已证伪',
};

export const VERIFICATION_TEXT_COLORS: Record<VerificationStatus, string> = {
  pending: 'text-slate-500 dark:text-slate-400',
  fulfilled: 'text-emerald-700 dark:text-emerald-400',
  partially_met: 'text-blue-700 dark:text-blue-400',
  delayed: 'text-amber-700 dark:text-amber-400',
  falsified: 'text-red-700 dark:text-red-400',
};

export const BRIDGE_STAGE_LABELS: Record<BridgeStage, string> = {
  theoretical: '学术理论突破',
  prototype: '实验室原型验证',
  early_capex: '早期资本开支与试点',
  mass_deployment: '产业规模商用',
};

export const NOTEBOOK_ITEM_LABELS: Record<NotebookItemType, string> = {
  viewpoint: '原声观点 / 论文',
  roundtable: '圆桌会诊纪要',
  chat: '大佬对话摘录',
  bridge: '科研→产业追踪',
  custom_note: '独立研判笔记',
};

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return publicationDate(d);
}

export function formatTimestampSec(sec: number | null | undefined): string | null {
  if (sec === null || sec === undefined || sec < 0) return null;
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = Math.floor(sec % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function extractYouTubeVideoId(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.replace('/', '').trim() || null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return v;
      const embedMatch = parsed.pathname.match(/\/embed\/([^/?]+)/);
      if (embedMatch) return embedMatch[1];
    }
  } catch {
    return null;
  }
  return null;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function formatMarkdownCitation(vp: ViewpointRecord): string {
  const dates = describeViewpointDates(vp.sourcePublishedDate, vp.sourceDateVerified ? vp.dateDetails : null);
  const published = dates.map(({ label, date }) => `${label} ${date}`).join(' · ') || '来源日期待核';
  const dateStr = vp.sourceDateVerified ? published : `${published} · 引文待核`;
  const sourceLabel = vp.sourceDateVerified ? '原始出处' : '待核出处';
  const target = forecastTarget(vp);
  const targetStr = target ? ` | 目标时间 ${target.label}` : '';
  const ts = formatTimestampSec(vp.videoTimestampSec);
  const citationText = vp.sourceCitation || vp.source?.title || (vp.source ? PLATFORM_LABELS[vp.source.platform] : '');
  let url = vp.source?.sourceUrl;
  if (url && extractYouTubeVideoId(url) && vp.videoTimestampSec != null) {
    const video = new URL(url);
    video.searchParams.set('t', String(vp.videoTimestampSec));
    url = video.href;
  }
  const sourceLine = vp.source
    ? `- **${sourceLabel}**: [${citationText}](${url})${ts ? ` (${ts})` : ''}`
    : vp.sourceCitation
      ? `- **${sourceLabel}**: ${vp.sourceCitation}`
      : '';
  const premiseLine = vp.reasoningPremise ? `- **推演前提**: ${vp.reasoningPremise}` : '';

  return [
    `> **${vp.leader.name}${vp.leader.nameCn ? ` (${vp.leader.nameCn})` : ''}** · ${vp.leader.company} ${vp.leader.title}`,
    `> **核心观点**: ${vp.summary}`,
    `> **${vp.sourceDateVerified ? '原文节选' : '历史记录引文（待核）'}**: "${vp.evidenceQuote}"`,
    vp.evidenceTranslation && vp.evidenceTranslation !== vp.evidenceQuote
      ? `> **中文参考译文**: ${vp.evidenceTranslation}`
      : '',
    '',
    `- **维度**: ${vp.domainTag} · ${VIEWPOINT_TYPE_LABELS[vp.viewpointType]}${targetStr} · ${dateStr}`,
    premiseLine,
    sourceLine,
  ]
    .filter(Boolean)
    .join('\n');
}

export function formatPkMarkdown(params: {
  domainLabel: string;
  leaderAName: string;
  leaderBName: string;
  viewpointsA: ViewpointRecord[];
  viewpointsB: ViewpointRecord[];
}): string {
  const renderList = (vps: ViewpointRecord[]) =>
    vps.length === 0
      ? '- 暂无该赛道入库观点'
      : vps
          .map(
            (v) => {
              const target = forecastTarget(v);
              return `- **${target ? `[${target.label}] ` : ''}${v.summary}**\n  - 推演前提：${v.reasoningPremise ?? '无'}\n  - 引文："${v.evidenceQuote}"（${v.sourceDateVerified ? formatDateShort(v.publishedAt) : '刊期与引文待核'}）`;
            },
          )
          .join('\n');

  return [
    `# 双人观点 PK：${params.leaderAName} vs. ${params.leaderBName}`,
    `赛道维度：${params.domainLabel}`,
    '',
    `## ${params.leaderAName}`,
    renderList(params.viewpointsA),
    '',
    `## ${params.leaderBName}`,
    renderList(params.viewpointsB),
  ].join('\n');
}

export function formatNotebookMarkdown(notebook: ResearchNotebookRecord): string {
  const lines: string[] = [
    `# ${notebook.title}`,
    `赛道维度：${notebook.domainTag} · 更新日期：${formatDateShort(notebook.updatedAt)}`,
    '',
  ];
  if (notebook.thesisSummary?.trim()) {
    lines.push('## 核心投资/研究假设', notebook.thesisSummary.trim(), '');
  }
  lines.push(`## 归档证据与推演记录（共 ${notebook.items.length} 条）`, '');

  notebook.items.forEach((item, idx) => {
    lines.push(`### ${String(idx + 1).padStart(2, '0')}. [${NOTEBOOK_ITEM_LABELS[item.itemType]}] ${item.title}`);
    lines.push('', item.excerpt);
    if (item.viewpoint) {
      lines.push(
        '',
        `> 引文（${item.viewpoint.leader.name} · ${item.viewpoint.sourceDateVerified ? formatDateShort(item.viewpoint.publishedAt) : '刊期与引文待核'}）："${item.viewpoint.evidenceQuote}"`
      );
      if (item.viewpoint.source?.sourceUrl) {
        lines.push(`> 来源链接：${item.viewpoint.source.sourceUrl}`);
      }
    }
    if (item.personalNote?.trim()) {
      lines.push('', `**我的独立判断笔记**：${item.personalNote.trim()}`);
    }
    lines.push('');
  });

  return lines.join('\n');
}
