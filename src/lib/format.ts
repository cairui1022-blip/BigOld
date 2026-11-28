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

export const HORIZON_TARGET_LABELS: Record<Exclude<TimeHorizon, 'none'>, string> = {
  '1m': '2026.12',
  '3m': '2027 Q1',
  '6m': '2027 Q2',
  '9m': '2027 Q3',
  '12m': '2027 Q4',
  '1y': '2027',
  '3y': '2029',
  '5y': '2031',
  '10y': '2036',
};

export const PLATFORM_LABELS: Record<PlatformType, string> = {
  youtube: 'YouTube 访谈',
  x: 'X (Twitter)',
  paper: '学术论文 / arXiv',
  news: '深度报道',
  manual: '手动投喂',
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  pending: '待到期验证',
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

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function formatMarkdownCitation(vp: ViewpointRecord): string {
  const dateStr = formatDateShort(vp.publishedAt);
  const targetStr = vp.targetYear ? ` | 目标年份: ${vp.targetYear}` : '';
  const ts = formatTimestampSec(vp.videoTimestampSec);
  const citationText = vp.sourceCitation || vp.source?.title || (vp.source ? PLATFORM_LABELS[vp.source.platform] : '');
  const sourceLine = vp.source
    ? `- **准确出处**: [${citationText}](${vp.source.sourceUrl})${ts ? ` (${ts})` : ''}`
    : vp.sourceCitation
      ? `- **准确出处**: ${vp.sourceCitation}`
      : '';
  const premiseLine = vp.reasoningPremise ? `- **推演前提**: ${vp.reasoningPremise}` : '';

  return [
    `> **${vp.leader.name}${vp.leader.nameCn ? ` (${vp.leader.nameCn})` : ''}** · ${vp.leader.company} ${vp.leader.title}`,
    `> **核心观点**: ${vp.summary}`,
    `> **原始文案（逐字原声）**: "${vp.evidenceQuote}"`,
    vp.evidenceTranslation && vp.evidenceTranslation !== vp.evidenceQuote
      ? `> **中文参考译文**: ${vp.evidenceTranslation}`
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
        `> 原声证据（${item.viewpoint.leader.name} · ${formatDateShort(item.viewpoint.publishedAt)}）："${item.viewpoint.evidenceQuote}"`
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
