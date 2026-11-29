import type { MatrixHorizon } from './constants.ts';
import { DATE_KIND_LABELS } from './viewpointDates.ts';
import { publicationDate } from './publicationWindow.ts';
import { manualPublicSourceUrl } from './sourceEvidence.ts';
import { reviewedForecasts } from './reviewedForecasts.ts';
import type { ViewpointRecord } from '../types/research.ts';

export const FORECAST_AS_OF = '2026-11-29';
export const FORECAST_METHOD = '相对期限从发言或署名原文首发日计算。预测按目标区间的末端归入一个窗口。只明确到年份的，按该年末归窗，仍显示原有精度。';

export const FORECAST_WINDOWS = [
  { key: '1m', months: 1, label: '1 个月内' },
  { key: '3m', months: 3, label: '1–3 个月' },
  { key: '6m', months: 6, label: '3–6 个月' },
  { key: '9m', months: 9, label: '6–9 个月' },
  { key: '12m', months: 12, label: '9–12 个月（至 1 年）' },
  { key: '3y', months: 36, label: '1–3 年' },
  { key: '5y', months: 60, label: '3–5 年' },
  { key: '10y', months: 120, label: '5–10 年' },
] as const;

type WindowKey = (typeof FORECAST_WINDOWS)[number]['key'];
export function forecastWindowKey(horizon: MatrixHorizon): WindowKey {
  return horizon === '1y' ? '12m' : horizon;
}

type ClaimType = 'prediction' | 'company_plan' | 'policy_goal';
type Unit = 'day' | 'month' | 'year';
type Timing =
  | { kind: 'relative'; unit: Unit; max: number; min?: number; relation: 'by' | 'after' | 'range' }
  | { kind: 'calendar'; end: string; start?: string; relation: 'by' | 'in' };
export type ForecastProgress = { label: string; date: string; publishedOn?: string; note: string; url: string };
export type ReviewedForecast = {
  leader: string;
  quote: string;
  timing: Timing;
  claimType?: ClaimType;
  anchor?: 'spoken' | 'first_published';
  scope?: string;
  progress?: ForecastProgress;
};

export type ForecastTarget = {
  anchor: string;
  anchorLabel: string;
  startsOn: string;
  endsOn: string;
  label: string;
  basis: string;
};
export type ForecastEntry = {
  viewpoint: ViewpointRecord;
  claimType: ClaimType;
  target: ForecastTarget | null;
  scope?: string;
  progress?: ForecastProgress;
};
export const FORECAST_CLAIM_LABELS: Record<ClaimType, string> = {
  prediction: '预测',
  company_plan: '机构计划',
  policy_goal: '政策目标',
};

const numbers: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12,
  一: 1, 两: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十二: 12,
};

function calendarDay(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
}

export function addCalendarMonths(date: string, months: number) {
  const [year, month, day] = date.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return calendarDay(year, month + months, Math.min(day, lastDay));
}

function addCalendarDays(date: string, days: number) {
  const [year, month, day] = date.split('-').map(Number);
  return calendarDay(year, month, day + days);
}

function offset(date: string, amount: number, unit: Unit) {
  return unit === 'day' ? addCalendarDays(date, amount) : addCalendarMonths(date, unit === 'year' ? amount * 12 : amount);
}

function calendarBounds(date: string) {
  if (date.length === 4) return [date + '-01-01', date + '-12-31'];
  if (date.length === 7) {
    const start = date + '-01';
    return [start, addCalendarDays(addCalendarMonths(start, 1), -1)];
  }
  return [date, date];
}

function audited(v: ViewpointRecord) {
  const review = reviewedForecasts[v.source?.sourceUrl ?? ''];
  return review?.leader === v.leader.name && v.evidenceQuote.includes(review.quote) ? review : undefined;
}

function explicitTiming(v: ViewpointRecord): Timing | null {
  // A classified horizon or estimated year alone does not establish the original deadline.
  const quote = v.evidenceQuote.toLowerCase();
  const english = [...quote.matchAll(/\b(within(?: the next)?|over the next|in) (\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|twelve)(?:\s*(?:to|[–-])\s*(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|twelve))? (day|month|year)s?\b/g)];
  const chinese = [...quote.matchAll(/(未来|接下来|(?:自|从)现在起)\s*(\d{1,3}|十二|[一两二三四五六七八九十])(?:\s*(个?月|年|[天日])?\s*(?:至|到|[–-])\s*(\d{1,3}|十二|[一两二三四五六七八九十]))?\s*([天日]|个?月|年)/g)];
  const calendar = [...quote.matchAll(/\b(by|in)\s+(20\d\d(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?)?)(?![\d-])|(截至|到|在)\s*(20\d\d)年\s*(底|前|内)?/g)];
  if (english.length + chinese.length + calendar.length !== 1) return null;

  const [date] = calendar;
  if (date) {
    const end = date[2] ?? date[4];
    const [, max] = calendarBounds(end);
    if (end.length === 10 && addCalendarDays(end, 0) !== end) return null;
    if (v.sourcePublishedDate && max < v.sourcePublishedDate) return null;
    const relation = date[1] === 'by' || date[3] === '截至' || date[3] === '到' || ['底', '前'].includes(date[5]) ? 'by' : 'in';
    return { kind: 'calendar', end, relation };
  }

  const [en] = english;
  const [cn] = chinese;
  const [, phrase, first, second, rawUnit] = en ?? [cn[0], cn[1], cn[2], cn[4], cn[5]];
  const chineseUnit = (token: string): Unit => token === '年' ? 'year' : token.endsWith('月') ? 'month' : 'day';
  if (cn?.[3] && chineseUnit(cn[3]) !== chineseUnit(rawUnit)) return null;
  const numeric = (token: string) => numbers[token] ?? Number(token);
  const max = numeric(second ?? first);
  const min = second ? numeric(first) : undefined;
  if (max <= 0 || (min !== undefined && (min <= 0 || min > max))) return null;
  const unit = en ? rawUnit as Unit : chineseUnit(rawUnit);
  return { kind: 'relative', unit, max, min, relation: min ? 'range' : phrase === 'in' ? 'after' : 'by' };
}

export function forecastOrigin(v: ViewpointRecord) {
  if (!v.sourceDateVerified || !v.sourcePublishedDate) return null;
  const kind = audited(v)?.anchor ?? v.dateDetails?.kind;
  if (kind === 'spoken') return { date: v.sourcePublishedDate, label: '发言日', exact: true };
  if (kind === 'first_published') return { date: v.sourcePublishedDate, label: '原文首发', exact: true };
  return { date: v.dateDetails?.firstPublishedOn ?? v.sourcePublishedDate, label: v.dateDetails?.firstPublishedOn ? '首发日' : kind ? DATE_KIND_LABELS[kind] : '来源记录日', exact: false };
}

export function forecastTarget(v: ViewpointRecord): ForecastTarget | null {
  const origin = forecastOrigin(v);
  if (!origin || !manualPublicSourceUrl(v.source?.sourceUrl)) return null;
  const reviewed = audited(v);
  const timing = reviewed?.timing ?? (v.viewpointType === 'prediction' ? explicitTiming(v) : null);
  if (!timing) return null;
  const common = { anchor: origin.date, anchorLabel: origin.label };
  if (timing.kind === 'relative') {
    if (!origin.exact) return null;
    const endsOn = offset(origin.date, timing.max, timing.unit);
    const startsOn = timing.min ? offset(origin.date, timing.min, timing.unit) : timing.relation === 'after' ? endsOn : origin.date;
    const unit = { day: '天', month: '个月', year: '年' }[timing.unit];
    const duration = timing.min ? `${timing.min}–${timing.max}` : timing.max;
    return {
      ...common,
      startsOn,
      endsOn,
      label: startsOn === endsOn ? endsOn : `${startsOn} 至 ${endsOn}`,
      basis: `原话期限 ${duration} ${unit}`,
    };
  }
  const [start] = calendarBounds(timing.start ?? timing.end);
  const [, endsOn] = calendarBounds(timing.end);
  const startsOn = timing.relation === 'by' ? origin.date : start;
  if (endsOn < origin.date) return null;
  const display = (date: string) => date.length === 4 ? date + ' 年' : date;
  const label = timing.start
    ? `${display(timing.start)}至 ${display(timing.end)}`
    : `${timing.relation === 'by' ? '截至 ' : ''}${display(timing.end)}`;
  return { ...common, startsOn, endsOn, label, basis: '原话给定日历时间' };
}

export type ForecastTimeline = {
  asOf: string;
  lookbackStart: string;
  reviewedViewpoints: number;
  coveredLeaders: number;
  windows: Array<(typeof FORECAST_WINDOWS)[number] & { from: string; through: string; entries: ForecastEntry[] }>;
  expired: ForecastEntry[];
  undated: ForecastEntry[];
  beyond: ForecastEntry[];
  unverified: ForecastEntry[];
};

export function buildForecastTimeline(viewpoints: ViewpointRecord[], asOf = FORECAST_AS_OF): ForecastTimeline {
  const lookbackStart = addCalendarMonths(asOf, -120);
  const covered = new Set<string>();
  const result: ForecastTimeline = {
    asOf, lookbackStart, reviewedViewpoints: 0, coveredLeaders: 0,
    windows: FORECAST_WINDOWS.map((window, index) => ({
      ...window,
      from: index === 0 ? asOf : addCalendarDays(addCalendarMonths(asOf, FORECAST_WINDOWS[index - 1].months), 1),
      through: addCalendarMonths(asOf, window.months),
      entries: [],
    })),
    expired: [], undated: [], beyond: [], unverified: [],
  };
  for (const viewpoint of viewpoints) {
    const origin = forecastOrigin(viewpoint);
    const isPublic = Boolean(manualPublicSourceUrl(viewpoint.source?.sourceUrl));
    if (origin && (origin.date < lookbackStart || origin.date > asOf)) continue;
    if (origin && isPublic) {
      result.reviewedViewpoints++;
      covered.add(viewpoint.leaderId);
    }
    const review = audited(viewpoint);
    if (viewpoint.viewpointType !== 'prediction' && !review) continue;
    const target = forecastTarget(viewpoint);
    const progress = target ? forecastProgress(viewpoint, asOf) : undefined;
    const entry = { viewpoint, target, claimType: review?.claimType ?? 'prediction', scope: review?.scope, progress } satisfies ForecastEntry;
    if (!origin || !isPublic) result.unverified.push(entry);
    else if (!target) result.undated.push(entry);
    else if (target.endsOn < asOf) result.expired.push(entry);
    else (result.windows.find(window => target.endsOn <= window.through)?.entries ?? result.beyond).push(entry);
  }
  result.coveredLeaders = covered.size;
  for (const entries of [...result.windows.map(window => window.entries), result.expired, result.beyond]) {
    entries.sort((a, b) => a.target!.endsOn.localeCompare(b.target!.endsOn) || a.target!.startsOn.localeCompare(b.target!.startsOn));
  }
  return result;
}

export function forecastProgress(v: ViewpointRecord, asOf: string) {
  const recorded = verifiedForecastProgress(v, asOf);
  const sourced = audited(v)?.progress;
  return recorded ?? (sourced && (sourced.publishedOn ?? sourced.date) <= asOf ? sourced : undefined);
}

export function verifiedForecastProgress(v: ViewpointRecord, asOf: string): ForecastProgress | undefined {
  const url = manualPublicSourceUrl(v.verificationEvidenceUrl);
  const date = v.verifiedAt && publicationDate(new Date(v.verifiedAt));
  if (!url || !date || date > asOf || date < (forecastOrigin(v)?.date ?? asOf) || !v.verificationNote?.trim() || v.verificationStatus === 'pending') return;
  const labels = { fulfilled: '已兑现', partially_met: '部分兑现', delayed: '已延期', falsified: '已证伪' };
  return { label: labels[v.verificationStatus], date, note: v.verificationNote, url: url.href };
}
