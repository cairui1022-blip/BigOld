import { useLanguage } from '../context/LanguageContext.tsx';
import type { LeaderBiography, LeaderBiographyItem } from '../types/research.ts';

function BiographyList({ title, items }: { title: string; items: LeaderBiographyItem[] }) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#11141B]">
      <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <ol role="list" className="border-l border-slate-200 dark:border-slate-700">
        {items.map(({ period, description, source }) => (
          <li key={description} className="relative pl-4 pb-4 last:pb-0">
            <span
              aria-hidden="true"
              className="absolute -left-1 top-1.5 size-[7px] rounded-full bg-slate-400 dark:bg-slate-500"
            />
            <div className="text-xs font-medium tabular-nums text-slate-600 dark:text-slate-400" lang="zh-CN">
              {period}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-slate-800 dark:text-slate-200" lang="zh-CN">
              {description}
            </p>
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block max-w-full break-words text-xs leading-relaxed text-sky-700 underline underline-offset-2 hover:text-sky-900 dark:text-sky-300 dark:hover:text-sky-100"
              lang="zh-CN"
            >
              {source.label}
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function LeaderBiographySection({ biography }: { biography: LeaderBiography | null }) {
  const { t } = useLanguage();

  return (
    <section aria-labelledby="leader-biography-heading" className="space-y-3">
      <h2 id="leader-biography-heading" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        {t('履历与成就', 'Career and achievements')}
      </h2>
      {biography ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <BiographyList title={t('主要履历', 'Career milestones')} items={biography.career} />
          <BiographyList title={t('代表成就', 'Selected achievements')} items={biography.achievements} />
        </div>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t('暂无已整理的公开履历。', 'Public biography pending.')}
        </p>
      )}
    </section>
  );
}
