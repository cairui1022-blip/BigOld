import { predictionReviewStatus } from '../lib/format.ts';
import type { ViewpointRecord } from '../types/research.ts';

export function ViewpointEvidenceStatus({ viewpoint }: { viewpoint: ViewpointRecord }) {
  const review = predictionReviewStatus(viewpoint);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
      <span className={`rounded px-1.5 py-0.5 ${viewpoint.sourceDateVerified
        ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
        : 'bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200'}`}>
        {viewpoint.sourceDateVerified ? '出处已核对' : '出处待核对'}
      </span>
      {review && <span className={`font-medium ${review.tone}`}>复盘 · {review.label}</span>}
    </span>
  );
}
