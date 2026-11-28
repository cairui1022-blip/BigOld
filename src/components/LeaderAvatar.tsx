import React from 'react';

const TONE_CLASSES: Record<string, string> = {
  slate: 'bg-slate-900 text-slate-50 dark:bg-slate-100 dark:text-slate-900',
  emerald: 'bg-emerald-900 text-emerald-50 dark:bg-emerald-950 dark:text-emerald-200 border border-emerald-700/40',
  zinc: 'bg-zinc-800 text-zinc-50 dark:bg-zinc-200 dark:text-zinc-900',
  blue: 'bg-blue-900 text-blue-50 dark:bg-blue-950 dark:text-blue-200 border border-blue-700/40',
  indigo: 'bg-indigo-900 text-indigo-50 dark:bg-indigo-950 dark:text-indigo-200 border border-indigo-700/40',
  amber: 'bg-amber-900 text-amber-50 dark:bg-amber-950 dark:text-amber-200 border border-amber-700/40',
  stone: 'bg-stone-800 text-stone-50 dark:bg-stone-200 dark:text-stone-900',
  sky: 'bg-sky-900 text-sky-50 dark:bg-sky-950 dark:text-sky-200 border border-sky-700/40',
  teal: 'bg-teal-900 text-teal-50 dark:bg-teal-950 dark:text-teal-200 border border-teal-700/40',
  violet: 'bg-violet-900 text-violet-50 dark:bg-violet-950 dark:text-violet-200 border border-violet-700/40',
  cyan: 'bg-cyan-900 text-cyan-50 dark:bg-cyan-950 dark:text-cyan-200 border border-cyan-700/40',
  rose: 'bg-rose-900 text-rose-50 dark:bg-rose-950 dark:text-rose-200 border border-rose-700/40',
};

export function LeaderAvatar({
  initials,
  tone,
  size = 'md',
}: {
  initials: string;
  tone: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'xs'
      ? 'w-6 h-6 text-[10px]'
      : size === 'sm'
        ? 'w-7 h-7 text-[11px]'
        : size === 'lg'
          ? 'w-12 h-12 text-sm'
          : 'w-9 h-9 text-xs';

  const toneClass = TONE_CLASSES[tone] ?? TONE_CLASSES.slate;

  return (
    <div
      className={`${sizeClass} ${toneClass} rounded-md flex items-center justify-center font-mono font-semibold tracking-tight shrink-0 select-none`}
      aria-hidden="true"
    >
      {initials.slice(0, 2)}
    </div>
  );
}
