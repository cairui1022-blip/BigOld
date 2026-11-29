import { DATE_KINDS, DATE_KIND_LABELS, type DateDetails } from '../lib/viewpointDates.ts';
import { publicationDate } from '../lib/publicationWindow.ts';

export function DateDetailsFields({ details, onChange }: { details: DateDetails; onChange: (next: DateDetails) => void }) {
  const field = 'w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900';
  const today = publicationDate(new Date());
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      <label className="space-y-1.5 text-xs font-medium">
        <span className="block">观点日期类型</span>
        <select className={field} value={details.kind ?? ''} onChange={event =>
          onChange({ ...details, kind: event.target.value ? event.target.value as DateDetails['kind'] : undefined })}>
          <option value="">仅知来源日期</option>
          {DATE_KINDS.map(kind => <option key={kind} value={kind}>{DATE_KIND_LABELS[kind]}</option>)}
        </select>
      </label>
      <label className="space-y-1.5 text-xs font-medium">
        <span className="block">首发日（选填）</span>
        <input type="date" className={field} max={today} value={details.firstPublishedOn ?? ''}
          onChange={event => onChange({ ...details, firstPublishedOn: event.target.value || undefined })} />
      </label>
      <label className="space-y-1.5 text-xs font-medium">
        <span className="block">转刊日（选填）</span>
        <input type="date" className={field} max={today} value={details.republishedOn ?? ''}
          onChange={event => onChange({ ...details, republishedOn: event.target.value || undefined })} />
      </label>
    </div>
  );
}
