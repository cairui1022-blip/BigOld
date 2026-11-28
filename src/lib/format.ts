import type { PlatformType, TimeHorizon, ViewpointRecord, ViewpointType } from '../types/research.ts';

export const VIEWPOINT_TYPE_LABELS: Record<ViewpointType, string> = {
  prediction: '趋势预测',
  value: '底层价值观',
  judgment: '现状判断',
};

export const HORIZON_LABELS: Record<TimeHorizon, string> = {
  '3y': '未来 3 年',
  '5y': '未来 5 年',
  '10y': '未来 10 年',
  none: '无特定年限',
};

export const PLATFORM_LABELS: Record<PlatformType, string> = {
  youtube: 'YouTube 访谈',
  x: 'X (Twitter)',
  news: '深度报道',
  manual: '手动投喂',
};

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toISOString().slice(0, 10);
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

export function formatMarkdownCitation(vp: ViewpointRecord): string {
  const dateStr = formatDateShort(vp.publishedAt);
  const targetStr = vp.targetYear ? ` | 目标年份: ${vp.targetYear}` : '';
  const ts = formatTimestampSec(vp.videoTimestampSec);
  const sourceLine = vp.source
    ? `- **出处**: [${vp.source.title || PLATFORM_LABELS[vp.source.platform]}](${vp.source.sourceUrl})${ts ? ` (${ts})` : ''}`
    : '';
  const premiseLine = vp.reasoningPremise ? `- **推演前提**: ${vp.reasoningPremise}` : '';

  return [
    `> **${vp.leader.name}${vp.leader.nameCn ? ` (${vp.leader.nameCn})` : ''}** · ${vp.leader.company} ${vp.leader.title}`,
    `> **核心观点**: ${vp.summary}`,
    `> **原文证据**: "${vp.evidenceQuote}"`,
    vp.evidenceTranslation && vp.evidenceTranslation !== vp.evidenceQuote
      ? `> **参考译文**: ${vp.evidenceTranslation}`
      : '',
    '',
    `- **维度**: ${vp.domainTag} · ${VIEWPOINT_TYPE_LABELS[vp.viewpointType]}${targetStr} · 发布于 ${dateStr}`,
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
            (v) =>
              `- **${v.targetYear ? `[${v.targetYear}] ` : ''}${v.summary}**\n  - 推演前提：${v.reasoningPremise ?? '无'}\n  - 原声证据："${v.evidenceQuote}"（${formatDateShort(v.publishedAt)}）`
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
