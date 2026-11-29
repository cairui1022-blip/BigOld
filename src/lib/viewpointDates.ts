import { publicationDate } from './publicationWindow.ts';

export const DATE_KINDS = ['spoken', 'first_published', 'published', 'released', 'republished'] as const;
export const DATE_KIND_LABELS = {
  spoken: '发言日',
  first_published: '首发日',
  published: '刊出日',
  released: '上线日',
  republished: '转刊日',
} as const;

export type DateDetails = {
  kind?: (typeof DATE_KINDS)[number];
  firstPublishedOn?: string;
  republishedOn?: string;
};

export function dateDetailsError(details: DateDetails | null | undefined, primary: string, now = new Date()) {
  if (!details?.kind && !details?.firstPublishedOn && !details?.republishedOn) return null;
  if (!primary) return '请先填写观点日期。';
  const { kind, firstPublishedOn, republishedOn } = details;
  const today = publicationDate(now);
  if ([primary, firstPublishedOn, republishedOn].some(date => date && date > today)) {
    return '发言和刊载日期不能晚于今天。';
  }
  if ((kind === 'first_published' && firstPublishedOn && firstPublishedOn !== primary)
      || (kind === 'republished' && republishedOn && republishedOn !== primary)) {
    return '同一日期类型的两处填写需要一致。';
  }
  const first = kind === 'first_published' ? primary : firstPublishedOn;
  const later = kind === 'republished' ? primary : republishedOn;
  if ((first && later && later < first)
      || (kind === 'spoken' && [first, later].some(date => date && date < primary))) {
    return '请按发言、首发、转刊的先后顺序核对日期。';
  }
  return null;
}

export function describeViewpointDates(primary: string | null, details?: DateDetails | null) {
  const dates = [];
  if (primary) dates.push({ label: details?.kind ? DATE_KIND_LABELS[details.kind] : '来源记录日', date: primary });
  if (details?.firstPublishedOn && (details.kind !== 'first_published' || details.firstPublishedOn !== primary)) {
    dates.push({ label: DATE_KIND_LABELS.first_published, date: details.firstPublishedOn });
  }
  if (details?.republishedOn && (details.kind !== 'republished' || details.republishedOn !== primary)) {
    dates.push({ label: DATE_KIND_LABELS.republished, date: details.republishedOn });
  }
  return dates;
}
