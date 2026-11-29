import { DateDetailsFields } from './DateDetailsFields.tsx';
import { dateDetailsError, type DateDetails } from '../lib/viewpointDates.ts';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAdminDraft } from '../lib/useAdminDraft.ts';
import { apiPost, apiPostFile } from '../lib/api.ts';
import { DOMAIN_TAGS, PLATFORMS, type PlatformType } from '../lib/constants.ts';
import { PLATFORM_LABELS, formatTimestampSec } from '../lib/format.ts';
import { publicEvidenceUrl } from '../lib/sourceEvidence.ts';
import { MAX_SOURCE_TEXT, MAX_SOURCE_VIDEO, SOURCE_VIDEO_TYPES, type ManualSourceDraft, type SourceQuote } from '../lib/manualSourceTypes.ts';
import type { LeaderRecord } from '../types/research.ts';

const fieldClass = 'block w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
const buttonClass = 'rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white disabled:opacity-45 dark:bg-slate-100 dark:text-slate-900';
type ReviewQuote = SourceQuote & { checked: boolean; status?: string; viewpointId?: string };
export type SupplementInput = { sourceUrl: string; sourceTitle: string; rawText: string; queueId?: string };
export type IntakeProgress = 'in_progress' | 'processed';
type ConfirmResult = {
  imported: number;
  updated: number;
  duplicates: number;
  needsReview: number;
  rows: Array<{ index: number; status: 'imported' | 'updated' | 'duplicate' | 'needs_review'; reason?: string; viewpointId?: string }>;
};

function emptyQuote(leaderName = ''): ReviewQuote {
  return { leaderName, summary: '', evidenceQuote: '', videoTimestampSec: null, domainTag: '', checked: false };
}

export function ManualSourcePanel({ leaders, onImported, onOpenExisting, prefill, onPrefillUsed, onQueueProgress }: {
  leaders: LeaderRecord[];
  onImported: () => void;
  onOpenExisting: (id: string) => void;
  prefill: SupplementInput | null;
  onPrefillUsed: () => void;
  onQueueProgress: (id: string, progress: IntakeProgress) => void;
}) {
  const [sourceUrl, setSourceUrl] = useAdminDraft('source-url', '');
  const [queueId, setQueueId] = useAdminDraft<string | null>('source-queue-id', null);
  const [sourceTitle, setSourceTitle] = useAdminDraft('source-prefill-title', '');
  const [text, setText] = useAdminDraft('source-text', '');
  const [file, setFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useAdminDraft<ManualSourceDraft | null>('source-preview', null);
  const [quotes, setQuotes] = useAdminDraft<ReviewQuote[]>('source-quotes', []);
  const [dateDetails, setDateDetails] = useAdminDraft<DateDetails>('source-date-details', {});
  const [checkedSource, setCheckedSource] = useAdminDraft('source-confirmation', false);
  const [working, setWorking] = useState<'analyze' | 'save' | null>(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');

  function updateQuote(index: number, patch: Partial<ReviewQuote>) {
    setQuotes(previous => previous.map((quote, position) => position === index ? { ...quote, ...patch } : quote));
  }

  function invalidatePreview() {
    setDraft(null);
    setDateDetails({});
    setQuotes([]);
    setCheckedSource(false);
    setError('');
    setResult('');
  }

  function applyPrefill() {
    if (!prefill) return;
    setSourceUrl(prefill.sourceUrl);
    setSourceTitle(prefill.sourceTitle);
    setQueueId(prefill.queueId ?? null);
    if (prefill.queueId) onQueueProgress(prefill.queueId, 'in_progress');
    setText(prefill.rawText.slice(0, MAX_SOURCE_TEXT));
    setFile(null);
    if (fileInput.current) fileInput.current.value = '';
    invalidatePreview();
    onPrefillUsed();
  }

  const hasInput = Boolean(sourceUrl || text || draft || file);
  useEffect(() => {
    if (prefill && !working && !hasInput) applyPrefill();
  }, [prefill, working, hasInput]);

  async function analyze(event: FormEvent) {
    event.preventDefault();
    setError('');
    setResult('');
    setWorking('analyze');
    try {
      let rawText = text.trim();
      if (!rawText && file) {
        if (/\.(srt|vtt|txt|md)$/i.test(file.name)) {
          rawText = (await file.text()).trim();
          if (!rawText) throw new Error('该正文或字幕文件为空。');
          if (rawText.length > MAX_SOURCE_TEXT) throw new Error('正文或字幕最多 4 万字，请截取需要补录的部分。');
        } else {
          const mime = file.type || ({ mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' }[
            file.name.split('.').at(-1)?.toLowerCase() ?? ''
          ] ?? '');
          if (!SOURCE_VIDEO_TYPES.some(allowed => allowed === mime)) throw new Error('请选择支持的正文、字幕或视频文件。');
          if (file.size > MAX_SOURCE_VIDEO) throw new Error('短视频上限为 12 MB。长视频可使用原始链接或字幕。');
          ({ rawText } = await apiPostFile<{ rawText: string }>('/api/clipper/source/transcribe', file, mime));
        }
      }
      const preview = await apiPost<ManualSourceDraft>('/api/clipper/source/preview', {
        sourceUrl: sourceUrl.trim(), rawText, sourceTitle: file?.name.slice(0, 300) || sourceTitle,
      });
      setDraft(preview);
      setDateDetails({});
      setQuotes(preview.quotes.length > 0
        ? preview.quotes.map(quote => ({ ...quote, checked: false }))
        : [emptyQuote()]);
      setCheckedSource(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '识别材料失败。');
    } finally {
      setWorking(null);
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft || working || dateDetailsError(dateDetails, draft.publishedAt)) return;
    const selected = quotes.flatMap((quote, index) => quote.checked && !quote.status ? [{ quote, index }] : []);
    if (selected.length === 0) return;
    setWorking('save');
    setError('');
    setResult('');
    try {
      const response = await apiPost<ConfirmResult>('/api/clipper/source/confirm', {
        rows: selected.map(({ quote }) => ({
          leaderName: quote.leaderName,
          evidenceQuote: quote.evidenceQuote,
          summary: quote.summary.trim() || quote.evidenceQuote.trim().slice(0, 120),
          videoTimestampSec: quote.videoTimestampSec,
          domainTag: quote.domainTag,
          sourceUrl: draft.sourceUrl,
          sourceTitle: draft.sourceTitle,
          platform: draft.platform,
          publishedAt: draft.publishedAt,
          dateDetails,
          sourceDateVerified: checkedSource,
          originalText: draft.rawText || undefined,
        })),
      });
      setQuotes(previous => previous.map((quote, index) => {
        const row = response.rows.find(item => selected[item.index]?.index === index);
        if (!row) return quote;
        if (row.status === 'needs_review') return { ...quote, status: undefined, checked: true };
        return { ...quote, checked: false, viewpointId: row.viewpointId,
          status: row.status === 'imported' ? '已入库' : row.status === 'updated' ? '已核对更新' : '已有相同引文' };
      }));
      const rejected = response.rows.flatMap(row => row.status === 'needs_review'
        ? [`引文 ${selected[row.index].index + 1} · ${row.reason}`] : []);
      if (rejected.length) setError(rejected.join('\n'));
      setResult(`已入库 ${response.imported} 条 · 重复 ${response.duplicates} 条 · 待核对 ${response.needsReview} 条${response.updated ? ` · 已核对更新 ${response.updated} 条` : ''}`);
      if (response.imported || response.updated) onImported();
      if (queueId && !response.needsReview && (response.imported || response.updated || response.duplicates)) {
        onQueueProgress(queueId, 'processed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '确认入库失败。');
    } finally {
      setWorking(null);
    }
  }

  const selectedCount = quotes.filter(quote => quote.checked && !quote.status).length;
  const validRows = quotes.every(quote => !quote.checked || (
    quote.leaderName && quote.domainTag && quote.evidenceQuote.trim().length >= 4
    && (!quote.summary.trim() || quote.summary.trim().length >= 4)
  ));
  const dateProblem = draft && dateDetailsError(dateDetails, draft.publishedAt);
  const draftUrl = publicEvidenceUrl(draft?.sourceUrl);
  const allSaved = quotes.length > 0 && quotes.every(quote => quote.status);

  return (
    <section className="space-y-4 text-slate-900 dark:text-slate-100" aria-labelledby="manual-source-title">
      <form onSubmit={analyze} className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11141B]">
        <div>
          <h2 id="manual-source-title" className="text-sm font-semibold">补充文章或视频</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">粘贴链接、正文或字幕。后台会识别有明确归属的原话供你核对。</p>
        </div>
        {prefill && hasInput && !working && <div className="space-y-2 rounded bg-amber-50 p-3 text-xs dark:bg-amber-950">
          <p>当前有补录草稿。带入新线索会替换该草稿。</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={applyPrefill} className="font-medium underline">替换为新线索</button>
            <button type="button" onClick={onPrefillUsed} className="underline">继续当前草稿</button>
          </div>
        </div>}
        <fieldset disabled={Boolean(working)} className="space-y-3">
          <label className="block space-y-1.5 text-xs font-medium">
            <span className="block">公开文章或视频链接</span>
            <input type="url" maxLength={600} value={sourceUrl}
              onChange={event => { setSourceUrl(event.target.value); setSourceTitle(''); setQueueId(null); invalidatePreview(); }}
              placeholder="https://…" className={fieldClass} />
          </label>
          <label className="block space-y-1.5 text-xs font-medium">
            <span id="manual-source-text-label" className="block">正文或逐字稿</span>
            <textarea aria-labelledby="manual-source-text-label" rows={4} value={text} maxLength={MAX_SOURCE_TEXT}
              onChange={event => {
                setText(event.target.value);
                if (file) {
                  setFile(null);
                  if (fileInput.current) fileInput.current.value = '';
                }
                invalidatePreview();
              }}
              placeholder={'例如：[00:02:15] 雷军：这里粘贴原话'} className={fieldClass} />
          </label>
          <label className="block space-y-1.5 text-xs font-medium">
            <span id="manual-source-file-label" className="block">上传正文、字幕或短视频</span>
            <input ref={fileInput} type="file" accept=".txt,.md,.srt,.vtt,.mp4,.webm,.mov" className="block max-w-full text-xs"
              aria-labelledby="manual-source-file-label" aria-describedby="manual-source-file-help"
              onChange={event => {
                const latest = event.target.files?.[0] ?? null;
                setFile(latest);
                if (latest) setText('');
                invalidatePreview();
              }} />
            <span id="manual-source-file-help" className="block font-normal text-slate-500 dark:text-slate-400">短视频上限 12 MB，支持 3 分钟内本地转写。未安装本地模型时，可用已配置的 Gemini 转写。</span>
          </label>
          <button type="submit" className={buttonClass}
            disabled={!sourceUrl.trim() && !text.trim() && !file}>
            {working === 'analyze' ? '正在识别原话…' : '识别人物和原话'}
          </button>
        </fieldset>
      </form>

      {draft && (
        <form onSubmit={save} className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11141B]">
          <div>
            <h3 className="text-sm font-semibold">核对归属与出处</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">勾选已核对的原话后更新人物档案。刊期待核的材料会进入历史库。</p>
          </div>
          {draft.notice && <p className="text-xs text-amber-800 dark:text-amber-300">{draft.notice}</p>}
          <fieldset disabled={Boolean(working) || allSaved} className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1.5 text-xs font-medium">
              <span className="block">出处标题</span>
              <input required maxLength={300} value={draft.sourceTitle} className={fieldClass}
                onChange={event => setDraft({ ...draft, sourceTitle: event.target.value })} />
            </label>
            <label className="space-y-1.5 text-xs font-medium">
              <span className="block">观点日期</span>
              <input type="date" value={draft.publishedAt} className={fieldClass}
                onChange={event => { setDraft({ ...draft, publishedAt: event.target.value }); setCheckedSource(false); }} />
            </label>
            <label className="space-y-1.5 text-xs font-medium">
              <span className="block">来源平台</span>
              <select value={draft.platform} className={fieldClass}
                onChange={event => setDraft({ ...draft, platform: event.target.value as PlatformType })}>
                {PLATFORMS.map(platform => <option key={platform} value={platform}>{PLATFORM_LABELS[platform]}</option>)}
              </select>
            </label>
            <div className="sm:col-span-3">
              <DateDetailsFields details={dateDetails} onChange={next => { setDateDetails(next); setCheckedSource(false); }} />
              {dateProblem && <p className="mt-2 text-xs text-red-700 dark:text-red-400">{dateProblem}</p>}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {draftUrl && <a href={draftUrl.href} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline dark:text-blue-400">打开原始出处</a>}
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={checkedSource} disabled={!draftUrl || !draft.publishedAt || Boolean(working) || allSaved}
                onChange={event => setCheckedSource(event.target.checked)} />
              已核对出处和日期
            </label>
          </div>
          {draft.rawText && <details className="text-xs text-slate-600 dark:text-slate-400">
            <summary className="cursor-pointer">查看识别所用原文</summary>
            <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-words rounded bg-slate-50 p-3 dark:bg-slate-900">{draft.rawText}</pre>
          </details>}
          {draft.suggestedLeader && quotes.some(quote => !quote.leaderName) && (
            <p className="text-xs text-slate-600 dark:text-slate-400">标题提示人物为 {draft.suggestedLeader}，请对照原始材料核对说话人。</p>
          )}
          {draft.quotes.length === 0 && (
            <p className="text-xs text-slate-600 dark:text-slate-400">没有识别到可确认归属的原话。可在下方手动填写说话人和原话。</p>
          )}
          <div className="space-y-3">
            {quotes.map((quote, index) => {
              const deactivate = Boolean(quote.status) || Boolean(working);
              const indexLabel = `引文 ${index + 1}`;
              const timestamp = formatTimestampSec(quote.videoTimestampSec);
              return (
                <fieldset key={index} disabled={Boolean(working)} className="space-y-2.5 rounded-md border border-slate-200 px-3 pb-3 dark:border-slate-800">
                  <legend className="px-1 text-xs font-semibold">{indexLabel}{quote.speakerLabel ? ` · ${quote.speakerLabel}` : ''}{timestamp ? ` · ${timestamp}` : ''}</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="space-y-1 text-xs">
                      <span className="block">说话人</span>
                      <select disabled={deactivate} className={fieldClass} value={quote.leaderName}
                        onChange={event => updateQuote(index, { leaderName: event.target.value, checked: false })}>
                        <option value="">选择库中人物</option>
                        {leaders.map(leader => <option value={leader.name} key={leader.id}>
                          {leader.nameCn && leader.nameCn !== leader.name ? `${leader.nameCn} · ` : ''}{leader.name}
                        </option>)}
                      </select>
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="block">行业标签</span>
                      <select disabled={deactivate} className={fieldClass} value={quote.domainTag}
                        onChange={event => updateQuote(index, { domainTag: event.target.value as SourceQuote['domainTag'] })}>
                        <option value="">选择行业</option>
                        {DOMAIN_TAGS.map(domain => <option value={domain} key={domain}>{domain}</option>)}
                      </select>
                    </label>
                  </div>
                  <label className="block space-y-1 text-xs">
                    <span id={`manual-quote-label-${index}`} className="block">原话</span>
                    <textarea disabled={deactivate} aria-labelledby={`manual-quote-label-${index}`} rows={2} className={fieldClass} maxLength={2000} value={quote.evidenceQuote}
                      onChange={event => updateQuote(index, { evidenceQuote: event.target.value, checked: false })} />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="block">观点摘要</span>
                    <input disabled={deactivate} className={fieldClass} maxLength={120} value={quote.summary}
                      onChange={event => updateQuote(index, { summary: event.target.value })} placeholder="留空则使用原话开头" />
                  </label>
                  {quote.status ? <div className="flex gap-3 text-xs"><span className="text-emerald-700 dark:text-emerald-400">{quote.status}</span>
                    {quote.viewpointId && <button type="button" onClick={() => onOpenExisting(quote.viewpointId!)} className="text-blue-700 hover:underline dark:text-blue-400">打开已有观点</button>}
                  </div> : (
                    <label className="flex items-center gap-1.5 text-xs">
                      <input type="checkbox" checked={quote.checked}
                        onChange={event => updateQuote(index, { checked: event.target.checked })} />
                      确认公开入库 {indexLabel}
                    </label>
                  )}
                </fieldset>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={buttonClass} disabled={Boolean(working) || !selectedCount || !validRows || Boolean(dateProblem)}>
              {working === 'save' ? '正在保存…' : `确认更新人物档案（${selectedCount} 条）`}
            </button>
            <button type="button" disabled={Boolean(working) || quotes.length >= 20}
              onClick={() => setQuotes(previous => [...previous, emptyQuote()])}
              className="text-xs font-medium text-blue-700 disabled:opacity-45 dark:text-blue-400">手动添加一条</button>
          </div>
          {selectedCount > 0 && !validRows && <p className="text-xs text-amber-800 dark:text-amber-300">请补全已勾选引文的说话人、行业标签和原话。</p>}
          {result && <p role="status" className="text-xs font-medium">{result}</p>}
        </form>
      )}
      {error && <p role="alert" className="whitespace-pre-line rounded-md bg-red-50 p-3 text-xs text-red-800 dark:bg-red-950 dark:text-red-300">{error}</p>}
    </section>
  );
}
