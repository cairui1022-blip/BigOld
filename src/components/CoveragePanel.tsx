import { useEffect, useState } from 'react';
import { apiGet } from '../lib/api.ts';
import { PLATFORM_LABELS } from '../lib/format.ts';
import type { CoverageResponse } from '../types/research.ts';

export function CoveragePanel({ onReviewPerson }: { onReviewPerson: (name: string) => void }) {
  const [data, setData] = useState<CoverageResponse | null>(null);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('');
  const [onlyGaps, setOnlyGaps] = useState(false);

  useEffect(() => {
    let active = true;
    apiGet<CoverageResponse>('/api/admin/coverage').then(
      response => { if (active) setData(response); },
      failure => { if (active) setError(failure.message); },
    );
    return () => { active = false; };
  }, []);

  const people = data?.people ?? [];
  const categories = [...new Set(people.map(person => person.category))].sort();
  const gaps = people.filter(person => person.independentSources < 2 || person.platforms.length < 2);
  const displayed = (onlyGaps ? gaps : people).filter(person => !category || person.category === category)
    .sort((a, b) => a.recentVerified - b.recentVerified || a.name.localeCompare(b.name));

  return (
    <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11141B]" aria-labelledby="coverage-heading">
      <div>
        <h2 id="coverage-heading" className="text-sm font-semibold">人物覆盖看板</h2>
        {data && <p className="mt-1 text-xs text-slate-500">近两年核对范围 {data.from} 至 {data.through} · {people.length} 位人物 · {gaps.length} 位来源覆盖不足</p>}
      </div>
      {error && <p role="alert" className="text-xs text-red-700 dark:text-red-400">{error}</p>}
      {!error && !data && <p role="status" className="text-xs text-slate-500">正在加载人物覆盖…</p>}
      {data && (
        <>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2">
              人物行业
              <select value={category} onChange={event => setCategory(event.target.value)}
                className="rounded border border-slate-200 px-2 py-1 dark:border-slate-700 dark:bg-slate-900">
                <option value="">全部行业</option>
                {categories.map(value => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={onlyGaps} onChange={event => setOnlyGaps(event.target.checked)} />
              仅看少于两种平台或两个独立来源
            </label>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                <tr>
                  {['人物', '行业', '近两年已核对', '独立来源', '平台类型', '最近已核发言', '操作'].map(label => (
                    <th key={label} scope="col" className="p-2 font-medium">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {displayed.map(person => (
                  <tr key={person.id}>
                    <th scope="row" className="p-2 font-medium">{person.nameCn || person.name}</th>
                    <td className="p-2">{person.category}</td>
                    <td className="p-2 tabular-nums">{person.recentVerified}</td>
                    <td className="p-2 tabular-nums">{person.independentSources}</td>
                    <td className="p-2">{person.platforms.map(platform => PLATFORM_LABELS[platform]).join('、') || '—'}</td>
                    <td className="p-2 tabular-nums">{person.latestPublishedDate || '—'}</td>
                    <td className="p-2"><button type="button" onClick={() => onReviewPerson(person.name)}
                      className="whitespace-nowrap text-blue-700 hover:underline dark:text-blue-400">查看观点</button></td>
                  </tr>
                ))}
                {displayed.length === 0 && <tr><td colSpan={7} className="p-5 text-center text-slate-500">暂无符合筛选的人物。</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
