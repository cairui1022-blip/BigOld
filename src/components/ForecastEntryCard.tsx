import { manualPublicSourceUrl } from '../lib/sourceEvidence.ts';
import { FORECAST_CLAIM_LABELS, forecastOrigin, type ForecastEntry } from '../lib/forecastTimeline.ts';
import type { ViewpointRecord } from '../types/research.ts';

export function ForecastEntryCard({ entry, asOf, onSelectEvidence, onOpenLeader }: {
  entry: ForecastEntry;
  asOf: string;
  onSelectEvidence: (viewpoint: ViewpointRecord) => void;
  onOpenLeader?: (id: string) => void;
}) {
  const { viewpoint, target, claimType, scope, progress } = entry;
  const origin = !manualPublicSourceUrl(viewpoint.source?.sourceUrl) ? null : target ? { label: target.anchorLabel, date: target.anchor } : forecastOrigin(viewpoint);
  const timeState = !target ? (origin ? '期限未明确' : '信源待核')
    : target.endsOn < asOf ? '目标期已过' : target.startsOn <= asOf ? '目标期进行中' : '目标期未开始';
  return (
    <article className="grid min-w-0 gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#11141B] sm:grid-cols-[12rem_minmax(0,1fr)]">
      <div className="space-y-1">
        <p className="text-xs text-slate-500 dark:text-slate-400">目标时间</p>
        <p className="text-sm font-semibold tabular-nums text-blue-800 dark:text-blue-300">{target?.label ?? '待确定'}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {origin ? <>{origin.label} <time dateTime={origin.date}>{origin.date}</time></> : '原话与发言日期待核'}
        </p>
        {target && <p className="text-xs text-slate-500 dark:text-slate-400">{target.basis}</p>}
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
          {onOpenLeader && <button type="button" onClick={() => onOpenLeader(viewpoint.leaderId)}
            className="font-semibold text-blue-800 hover:underline dark:text-blue-300">{viewpoint.leader.nameCn ?? viewpoint.leader.name}</button>}
          <span>{viewpoint.domainTag}</span>
          <span className="rounded bg-slate-100 px-2 py-0.5 dark:bg-slate-800">{FORECAST_CLAIM_LABELS[claimType]}</span>
          <span className="rounded bg-slate-100 px-2 py-0.5 dark:bg-slate-800">{timeState}</span>
        </div>
        <p className="text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100">{viewpoint.summary}</p>
        {scope && <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{scope}</p>}
        {target && (
          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            <span className="font-semibold">{progress?.label ?? '结果待核'}</span>
            {progress && <> · <time dateTime={progress.date}>{progress.date}</time> · {progress.note}{' '}
              <a className="text-blue-800 hover:underline dark:text-blue-300" href={progress.url} target="_blank" rel="noreferrer">结果出处</a></>}
          </p>
        )}
        <button type="button" onClick={() => onSelectEvidence(viewpoint)} className="text-xs font-medium text-blue-800 hover:underline dark:text-blue-300">查看原话与出处</button>
      </div>
    </article>
  );
}
