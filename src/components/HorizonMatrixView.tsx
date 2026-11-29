import { useEffect, useState } from 'react';
import { apiGet, apiPost } from '../lib/api.ts';
import { DOMAIN_TAGS } from '../lib/constants.ts';
import { FORECAST_METHOD, FORECAST_WINDOWS } from '../lib/forecastTimeline.ts';
import type { HorizonMatrixResponse, LeaderRecord, ViewpointRecord } from '../types/research.ts';
import { ForecastEntryCard } from './ForecastEntryCard.tsx';

interface HorizonMatrixViewProps {
  leaders: LeaderRecord[];
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (id: string) => void;
  onStartPkPair: (leaderAId: string, leaderBId: string, domainTag?: string) => void;
}

const archiveTabs = [
  { key: 'expired', label: '已到期' },
  { key: 'undated', label: '期限未明确' },
  { key: 'beyond', label: '超过十年' },
  { key: 'unverified', label: '信源待核' },
] as const;
type WindowKey = (typeof FORECAST_WINDOWS)[number]['key'];
type ForecastTab = 'future' | WindowKey | (typeof archiveTabs)[number]['key'];

const filterStyle = 'min-w-0 max-w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100';
const buttonStyle = 'rounded-lg border border-slate-200 px-3 py-2 text-left text-xs dark:border-slate-800';
const selectedStyle = 'border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100';

export function HorizonMatrixView({ leaders, onSelectEvidence, onOpenLeader, onStartPkPair }: HorizonMatrixViewProps) {
  const [matrix, setMatrix] = useState<HorizonMatrixResponse | null>(null);
  const [tab, setTab] = useState<ForecastTab>('future');
  const [visibleCount, setVisibleCount] = useState(15);
  const [domain, setDomain] = useState('all');
  const [person, setPerson] = useState('');
  const [comparison, setComparison] = useState('');
  const [loadError, setLoadError] = useState('');
  const [synthesis, setSynthesis] = useState<HorizonMatrixResponse['synthesis'] | null>(null);
  const [synthesisError, setSynthesisError] = useState('');
  const [synthesizing, setSynthesizing] = useState(false);

  useEffect(() => {
    let active = true;
    apiGet<HorizonMatrixResponse>('/api/horizon-matrix')
      .then(result => { if (active) setMatrix(result); })
      .catch(error => { if (active) setLoadError(error instanceof Error ? error.message : '加载预测时间线失败'); });
    return () => { active = false; };
  }, []);

  const matchesFilters = (vp: ViewpointRecord) =>
    (domain === 'all' || vp.domainTag === domain) && (!person || vp.leaderId === person || vp.leaderId === comparison);
  const timeline = matrix?.timeline;
  const windows = timeline?.windows.map(window => ({ ...window, entries: window.entries.filter(entry => matchesFilters(entry.viewpoint)) })) ?? [];
  const activeWindow = windows.find(window => window.key === tab);
  const archive = archiveTabs.find(item => item.key === tab);
  const future = windows.flatMap(window => window.entries);
  const rows = activeWindow?.entries ?? (archive && timeline ? timeline[archive.key].filter(entry => matchesFilters(entry.viewpoint)) : future);
  const resetSynthesis = () => { setSynthesis(null); setSynthesisError(''); };

  async function generateSynthesis(windowKey: WindowKey) {
    setSynthesizing(true);
    resetSynthesis();
    try {
      setSynthesis(await apiPost<HorizonMatrixResponse['synthesis']>('/api/horizon-synthesis', {
        timeHorizon: windowKey, domainTag: domain, leaderIds: person ? [person, comparison].filter(Boolean) : undefined,
      }));
    } catch (error) {
      setSynthesisError(error instanceof Error ? error.message : '综合研判生成失败');
    } finally {
      setSynthesizing(false);
    }
  }

  return (
    <section aria-label="预测时间线" className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">预测时间线</h1>
        {timeline && <p className="text-sm text-slate-700 dark:text-slate-300">
          基准日 <strong>{timeline.asOf}</strong>（北京时间） · 回看 {timeline.lookbackStart} 至 {timeline.asOf}
          {' · '}{timeline.coveredLeaders} 位人物有可回查日期 · {timeline.reviewedViewpoints} 条库内发言或署名文章
        </p>}
        <p className="max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-400">{FORECAST_METHOD}</p>
      </header>

      {loadError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{loadError}</p>}
      {!timeline && !loadError && <p role="status" className="text-sm text-slate-500">正在加载预测时间线…</p>}
      {timeline && <>
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-xs font-medium">领域
            <select className={filterStyle} value={domain} disabled={synthesizing}
              onChange={event => { setDomain(event.target.value); setVisibleCount(15); resetSynthesis(); }}>
              <option value="all">全部领域</option>
              {DOMAIN_TAGS.map(tag => <option key={tag}>{tag}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium">人物
            <select className={filterStyle} value={person} disabled={synthesizing}
              onChange={event => { setPerson(event.target.value); setComparison(''); setVisibleCount(15); resetSynthesis(); }}>
              <option value="">全部人物</option>
              {leaders.map(leader => <option key={leader.id} value={leader.id}>{leader.nameCn ?? leader.name}</option>)}
            </select>
          </label>
          {person && <label className="grid gap-1 text-xs font-medium">对照人物
            <select className={filterStyle} value={comparison} disabled={synthesizing}
              onChange={event => { setComparison(event.target.value); setVisibleCount(15); resetSynthesis(); }}>
              <option value="">选择人物</option>
              {leaders.filter(leader => leader.id !== person).map(leader => <option key={leader.id} value={leader.id}>{leader.nameCn ?? leader.name}</option>)}
            </select>
          </label>}
          {comparison && <button type="button" className={buttonStyle} onClick={() => onStartPkPair(person, comparison, domain)}>双人观点 PK</button>}
        </div>

        <div aria-label="未来时间窗口" className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {windows.map(window => (
            <button type="button" key={window.key} aria-pressed={tab === window.key} disabled={synthesizing}
              className={`${buttonStyle} ${tab === window.key ? selectedStyle : 'bg-white dark:bg-[#11141B]'}`}
              onClick={() => { setTab(window.key); setVisibleCount(15); resetSynthesis(); }}>
              <span className="flex flex-wrap justify-between gap-1 font-semibold">{window.label}<span>{window.entries.length} 条</span></span>
              <span className="mt-1 block font-mono text-[11px] text-slate-600 dark:text-slate-400">{window.from} 至 {window.through}</span>
            </button>
          ))}
        </div>
        <div aria-label="预测记录范围" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={tab === 'future'} disabled={synthesizing}
            className={`${buttonStyle} ${tab === 'future' ? selectedStyle : ''}`}
            onClick={() => { setTab('future'); setVisibleCount(15); resetSynthesis(); }}>全部未来 {future.length}</button>
          {archiveTabs.map(item => <button type="button" key={item.key} aria-pressed={tab === item.key} disabled={synthesizing}
            className={`${buttonStyle} ${tab === item.key ? selectedStyle : ''}`}
            onClick={() => { setTab(item.key); setVisibleCount(15); resetSynthesis(); }}>{item.label} {timeline[item.key].filter(entry => matchesFilters(entry.viewpoint)).length}</button>)}
        </div>

        <section aria-label="预测记录" className="space-y-3">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{activeWindow?.label ?? archive?.label ?? '未来十年'} · {rows.length} 条</h2>
            {activeWindow && rows.length > 1 && <button type="button" className={buttonStyle} disabled={synthesizing}
              onClick={() => void generateSynthesis(activeWindow.key)}>{synthesizing ? '正在生成…' : '生成共识与分歧'}</button>}
          </header>
          {tab === 'unverified' && <p className="text-xs text-slate-600 dark:text-slate-400">这些库内预测缺少可用于计算的已核实原话出处或日期，暂无法确认是否属于回看区间。</p>}
          {synthesisError && <p role="alert" className="text-xs text-red-700 dark:text-red-300">{synthesisError}</p>}
          {synthesis && <div className="grid gap-3 sm:grid-cols-2">
            {(['consensus', 'divergence'] as const).map(key => <section key={key} className="space-y-2 rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800">
              <h3 className="font-semibold">{key === 'consensus' ? '共识' : '分歧'}</h3>
              {synthesis[key].length === 0 && <p>暂无可归纳的观点。</p>}
              {synthesis[key].map((point, index) => <p key={index}>{point.text}{' '}
                {point.citations.map(citation => {
                  const entry = rows.find(row => row.viewpoint.id === citation.viewpointId);
                  return entry && <button type="button" key={citation.viewpointId} className="mr-2 text-blue-800 hover:underline dark:text-blue-300"
                    onClick={() => onSelectEvidence(entry.viewpoint)}>{citation.leaderName}</button>;
                })}
              </p>)}
            </section>)}
          </div>}
          {rows.length === 0 && <p className="rounded-xl border border-dashed border-slate-200 p-5 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">暂无符合条件的公开预测。</p>}
          {rows.slice(0, visibleCount).map(entry => <ForecastEntryCard key={entry.viewpoint.id} entry={entry} asOf={timeline.asOf}
            onSelectEvidence={onSelectEvidence} onOpenLeader={onOpenLeader} />)}
          {visibleCount < rows.length && <button type="button" className={buttonStyle} onClick={() => setVisibleCount(count => count + 15)}>查看更多（已显示 {visibleCount} / {rows.length}）</button>}
        </section>
      </>}
    </section>
  );
}
