import React, { useState } from 'react';
import { cn } from '../../utils/format';

interface AvatarProps {
  initials: string;
  src?: string | null;
  gradient?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  status?: 'Online' | 'Away' | 'Offline';
  title?: string;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  initials,
  src,
  gradient = 'from-indigo-500 to-violet-600',
  size = 'md',
  status,
  title,
  className,
}) => {
  const [imgError, setImgError] = useState(false);

  const sizes = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-7 w-7 text-[11px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-14 w-14 text-base',
  };

  const statusColor =
    status === 'Online' ? 'bg-emerald-500' : status === 'Away' ? 'bg-amber-400' : 'bg-slate-400';

  const showImage = Boolean(src && src.trim() && !imgError);

  return (
    <div className={cn('relative inline-flex shrink-0', className)} title={title}>
      {showImage ? (
        <img
          src={src!}
          alt={title || initials}
          onError={() => setImgError(true)}
          className={cn(
            'rounded-full object-cover ring-2 ring-white dark:ring-slate-900',
            sizes[size],
          )}
        />
      ) : (
        <div
          className={cn(
            'flex items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white ring-2 ring-white dark:ring-slate-900',
            gradient,
            sizes[size],
          )}
        >
          {initials}
        </div>
      )}
      {status && (
        <span
          className={cn(
            'absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-slate-900',
            statusColor,
          )}
        />
      )}
    </div>
  );
};
