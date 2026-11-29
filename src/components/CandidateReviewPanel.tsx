import { DATE_KINDS, describeViewpointDates } from '../lib/viewpointDates.ts';
import { useState } from 'react';
import { useAdminDraft } from '../lib/useAdminDraft.ts';
import { apiPost } from '../lib/api.ts';
import type { IntakeProgress, SupplementInput } from './ManualSourcePanel.tsx';
import { publicEvidenceUrl, sourceKey } from '../lib/sourceEvidence.ts';

type Status = 'ready' | 'duplicate' | 'needs_review' | 'imported' | 'updated';
type ReviewResponse = {
  rows: Array<{ index: number; status: Status; reason?: string; viewpointId?: string }>;
  imported: number;
  updated: number;
  duplicates: number;
  needsReview: number;
};
type Entry = { input: unknown; status: Status; reason?: string; viewpointId?: string; queueId?: string };

const statusLabels: Record<Status, string> = {
  ready: '可勾选', duplicate: '重复', needs_review: '待核对', imported: '已入库', updated: '已核对更新',
};

const field = (input: unknown, key: string): string => {
  if (input && typeof input === 'object' && key in input) {
    const value = (input as Record<string, unknown>)[key];
    if (typeof value === 'string') return value;
  }
  return '';
};

function pendingKey(input: unknown) {
  const url = field(input, 'sourceUrl');
  return JSON.stringify([
    field(input, 'leaderName'),
    url ? sourceKey(url) : field(input, 'sourceTitle') || field(input, 'title'),
    field(input, 'evidenceQuote'),
  ]);
}

function CandidateRow({ entry, selection, onOpenExisting, onSupplement, progress }: {
  entry: Entry;
  onOpenExisting?: (id: string) => void;
  onSupplement?: () => void;
  progress?: IntakeProgress;
  selection?: { checked: boolean; disabled: boolean; toggle: () => void };
}) {
  const { input, status, reason } = entry;
  const url = publicEvidenceUrl(field(input, 'sourceUrl'));
  const metadata = input && typeof input === 'object' && 'dateDetails' in input ? input.dateDetails : null;
  const dateDetails = {
    kind: DATE_KINDS.find(kind => kind === field(metadata, 'kind')),
    firstPublishedOn: field(metadata, 'firstPublishedOn') || undefined,
    republishedOn: field(metadata, 'republishedOn') || undefined,
  };
  const dates = describeViewpointDates(field(input, 'publishedAt') || null, dateDetails);
  return (
    <li className="flex gap-3 border-t border-slate-200 px-4 py-3 first:border-0 dark:border-slate-800">
      {selection && (
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 shrink-0"
          aria-label={`确认核对 ${field(input, 'leaderName')} ${field(input, 'summary')}`}
          checked={selection.checked}
          disabled={selection.disabled}
          onChange={selection.toggle}
        />
      )}
      <div className="min-w-0 space-y-1 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{field(input, 'leaderName') || '说话人待确认'}</span>
          {dates.length ? dates.map(({ label, date }) => <span key={label}>{label} {date}</span>) : <span>日期待确认</span>}
          <span className={status === 'ready' || status === 'imported' || status === 'updated' || progress === 'processed' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-800 dark:text-amber-300'}>
            {progress === 'processed' ? '已处理' : progress === 'in_progress' ? '补录中' : statusLabels[status]}
          </span>
        </div>
        {field(input, 'summary') && <p className="font-medium">{field(input, 'summary')}</p>}
        {field(input, 'evidenceQuote') && (
          <blockquote className="whitespace-pre-wrap break-words text-slate-600 dark:text-slate-300">{field(input, 'evidenceQuote')}</blockquote>
        )}
        {url && (
          <a href={url.href} target="_blank" rel="noopener noreferrer" className="inline-block break-all text-blue-700 hover:underline dark:text-blue-400">
            {field(input, 'sourceTitle') || field(input, 'title') || url.hostname}
          </a>
        )}
        {reason && <p className="text-slate-500 dark:text-slate-400">{reason}</p>}
        {entry.viewpointId && onOpenExisting && (
          <button type="button" onClick={() => onOpenExisting(entry.viewpointId!)} className="mr-3 text-blue-700 hover:underline dark:text-blue-400">打开已有观点</button>
        )}
        {onSupplement && <button type="button" onClick={onSupplement} className="text-blue-700 hover:underline dark:text-blue-400">{progress === 'processed' ? '再次补录' : '带入补录'}</button>}
      </div>
    </li>
  );
}

export function CandidateReviewPanel({ onImported, onOpenExisting, onOpenManual, onSupplement, queueProgress }: {
  onImported: () => void;
  onOpenExisting: (id: string) => void;
  onOpenManual: () => void;
  onSupplement: (input: SupplementInput) => void;
  queueProgress: Record<string, IntakeProgress>;
}) {
  const [entries, setEntries] = useAdminDraft<Entry[]>('candidate-entries', []);
  const [pending, setPending] = useAdminDraft<Entry[]>('candidate-pending', []);
  const [selected, setSelected] = useAdminDraft<number[]>('candidate-selection', []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');

  async function loadFile(file: File, pendingOnly: boolean) {
    setBusy(true);
    setError('');
    try {
      if (file.size > 5_000_000) throw new Error('JSON 文件须小于 5 MB，请拆分后重试。');
      const data = JSON.parse(await file.text());
      const rows: unknown = pendingOnly && data?.status === 'needs_review' ? data.candidates : data;
      if (!Array.isArray(rows) || rows.length < 1 || rows.length > 200) {
        throw new Error('请上传包含 1 至 200 条记录的 UTF-8 JSON 文件。超过 200 条可拆分上传。');
      }
      if (pendingOnly) {
        setPending(previous => {
          const received = new Set(previous.map(entry => pendingKey(entry.input)));
          const batchId = Date.now();
          const additions = rows.flatMap((input, index): Entry[] => {
            const key = pendingKey(input);
            if (received.has(key)) return [];
            received.add(key);
            return [{
              input, status: 'needs_review', queueId: `${batchId}-${previous.length + index}`,
              reason: field(input, 'reason') || field(input, 'reviewReason') || '待核对人物、原话和发布日期。',
            }];
          });
          return [...previous, ...additions];
        });
      } else {
        const preview = await apiPost<ReviewResponse>('/api/clipper/candidates/preview', { rows });
        setEntries(preview.rows.map(({ index, status, reason, viewpointId }) => ({ input: rows[index], status, reason, viewpointId })));
        setSelected([]);
        setResult('');
      }
    } catch (err) {
      setError(err instanceof SyntaxError ? 'JSON 无法解析，请检查格式和 UTF-8 编码。'
        : err instanceof Error ? err.message : '文件预览失败，请重试。');
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!selected.length || busy) return;
    setBusy(true);
    setError('');
    setResult('');
    try {
      const response = await apiPost<ReviewResponse>('/api/clipper/candidates/confirm', {
        rows: selected.map(index => entries[index].input),
      });
      setEntries(previous => {
        const next = [...previous];
        for (const { index, status, reason, viewpointId } of response.rows) {
          const position = selected[index];
          next[position] = { ...next[position], status, reason, viewpointId };
        }
        return next;
      });
      setSelected([]);
      setResult(`本次入库 ${response.imported} 条 · 重复 ${response.duplicates} 条 · 待核对 ${response.needsReview} 条${response.updated ? ` · 已核对更新 ${response.updated} 条` : ''}`);
      if (response.imported || response.updated) onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : '确认入库失败，请重试。');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="min-w-0 space-y-4 rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11141B]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">候选审核台</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">核对爬虫、Agent 和人工补充的材料，当前会话保留审核进度。</p>
        </div>
        <button type="button" onClick={onOpenManual} className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-400">人工补充材料</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {[false, true].map(pendingOnly => (
          <label key={String(pendingOnly)} className="min-w-0 space-y-2 text-xs font-medium">
            <span className="block">{pendingOnly ? '待核对文件（needs-review.json）' : '已核对文件（reviewed.json）'}</span>
            <input
              type="file"
              accept=".json,application/json"
              disabled={busy}
              className="block w-full text-xs file:mr-2 file:rounded-md file:border-0 file:bg-slate-100 file:px-2 file:py-1.5 dark:file:bg-slate-800 dark:file:text-slate-200"
              onChange={event => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (file) void loadFile(file, pendingOnly);
              }}
            />
          </label>
        ))}
      </div>
      {error && <p role="alert" className="text-xs text-red-700 dark:text-red-400">{error}</p>}
      {(entries.length > 0 || busy) && (
        <div className="space-y-3">
          {entries.length > 0 && <>
            <h3 className="text-xs font-semibold">待审核入库 · {entries.length} 条</h3>
            <ul className="max-h-[36rem] overflow-y-auto rounded-md border border-slate-200 dark:border-slate-800">
              {entries.map((entry, index) => (
                <CandidateRow key={index} entry={entry} onOpenExisting={onOpenExisting} selection={entry.status === 'ready' ? {
                  checked: selected.includes(index), disabled: busy,
                  toggle: () => setSelected(previous => previous.includes(index)
                    ? previous.filter(value => value !== index) : [...previous, index]),
                } : undefined} />
              ))}
            </ul>
            <button type="button" onClick={() => void confirm()} disabled={busy || selected.length === 0}
              className="rounded-md bg-slate-900 px-3 py-2 text-xs font-medium text-white disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900">
              确认入库（{selected.length} 条）
            </button>
          </>}
          {busy && <p role="status" className="text-xs text-slate-500">正在处理候选记录…</p>}
          {result && <p role="status" className="text-xs font-medium">{result}</p>}
        </div>
      )}
      {pending.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold">待核对线索 · {pending.length} 条</h3>
          <ul className="max-h-[28rem] overflow-y-auto rounded-md border border-slate-200 dark:border-slate-800">
            {pending.map((entry, index) => <CandidateRow key={entry.queueId ?? index} entry={entry}
              progress={entry.queueId ? queueProgress[entry.queueId] : undefined} onSupplement={() => onSupplement({
              queueId: entry.queueId,
              sourceUrl: field(entry.input, 'sourceUrl'),
              sourceTitle: field(entry.input, 'sourceTitle') || field(entry.input, 'title'),
              rawText: field(entry.input, 'rawText') || field(entry.input, 'evidenceQuote'),
            })} />)}
          </ul>
        </div>
      )}
    </section>
  );
}
