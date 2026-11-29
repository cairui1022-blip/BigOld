import { useState } from 'react';

const sizes = {
  xs: 'size-6 rounded text-[9px]',
  sm: 'size-8 rounded-md text-[10px]',
  md: 'size-10 rounded-md text-xs',
  lg: 'size-14 rounded-lg text-base',
} as const;

export function LeaderAvatar({
  initials,
  tone,
  name,
  avatarUrl,
  size = 'md',
}: {
  initials: string;
  tone: string;
  name?: string;
  avatarUrl?: string | null;
  size?: keyof typeof sizes;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  return (
    <div
      className={`${sizes[size]} grid shrink-0 place-items-center overflow-hidden select-none border border-slate-200/90 bg-slate-100 font-semibold text-slate-600 dark:border-slate-700/80 dark:bg-slate-800 dark:text-slate-300`}
      data-tone={tone}
    >
      {avatarUrl && avatarUrl !== failedUrl ? (
        <img
          src={avatarUrl}
          alt={name ? `${name} 头像` : ''}
          referrerPolicy="no-referrer"
          loading={size === 'lg' ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailedUrl(avatarUrl)}
          className="size-full object-cover object-[50%_22%]"
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </div>
  );
}
