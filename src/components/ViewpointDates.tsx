import { describeViewpointDates } from '../lib/viewpointDates.ts';
import { publicationDate } from '../lib/publicationWindow.ts';
import type { ViewpointRecord } from '../types/research.ts';

export function ViewpointDates({ viewpoint, showRecorded = false }: {
  viewpoint: ViewpointRecord;
  showRecorded?: boolean;
}) {
  const dates = describeViewpointDates(viewpoint.sourcePublishedDate, viewpoint.sourceDateVerified ? viewpoint.dateDetails : null);
  if (showRecorded) dates.unshift({ label: '入库日', date: publicationDate(new Date(viewpoint.createdAt)) });
  return (
    <span className="inline-flex flex-wrap gap-x-3 gap-y-1 text-slate-600 dark:text-slate-300">
      {dates.map(({ label, date }) => (
        <span key={label}>{label} <time className="font-mono tabular-nums" dateTime={date}>{date}</time></span>
      ))}
      {!viewpoint.sourcePublishedDate && <span>来源日期待核</span>}
    </span>
  );
}
