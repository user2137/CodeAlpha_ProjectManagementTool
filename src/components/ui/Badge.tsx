import React from 'react';
import type { Priority, ProjectStatus, TaskStatus } from '../../types';
import { cn } from '../../utils/format';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'slate';
  dot?: boolean;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  dot = false,
  className,
}) => {
  const styles: Record<NonNullable<BadgeProps['variant']>, { bg: string; dot: string }> = {
    default: {
      bg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
      dot: 'bg-slate-400',
    },
    slate: {
      bg: 'bg-slate-100 text-slate-700 border border-slate-200/80 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700/80',
      dot: 'bg-slate-400',
    },
    indigo: {
      bg: 'bg-indigo-50 text-indigo-700 border border-indigo-200/70 dark:bg-indigo-500/10 dark:text-indigo-300 dark:border-indigo-500/25',
      dot: 'bg-indigo-500',
    },
    emerald: {
      bg: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/25',
      dot: 'bg-emerald-500',
    },
    amber: {
      bg: 'bg-amber-50 text-amber-700 border border-amber-200/70 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/25',
      dot: 'bg-amber-500',
    },
    rose: {
      bg: 'bg-rose-50 text-rose-700 border border-rose-200/70 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/25',
      dot: 'bg-rose-500',
    },
    sky: {
      bg: 'bg-sky-50 text-sky-700 border border-sky-200/70 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/25',
      dot: 'bg-sky-500',
    },
  };

  const s = styles[variant];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        s.bg,
        className,
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} />}
      {children}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: Priority }> = ({ priority }) => {
  const variant = priority === 'High' ? 'rose' : priority === 'Medium' ? 'amber' : 'emerald';
  return (
    <Badge variant={variant} dot>
      {priority}
    </Badge>
  );
};

export const TaskStatusBadge: React.FC<{ status: TaskStatus }> = ({ status }) => {
  const variant =
    status === 'Completed' ? 'emerald' : status === 'In Progress' ? 'indigo' : 'slate';
  return (
    <Badge variant={variant} dot>
      {status}
    </Badge>
  );
};

export const ProjectStatusBadge: React.FC<{ status: ProjectStatus }> = ({ status }) => {
  const variant =
    status === 'Active'
      ? 'indigo'
      : status === 'Completed'
        ? 'emerald'
        : status === 'Planning'
          ? 'amber'
          : 'slate';
  return (
    <Badge variant={variant} dot>
      {status}
    </Badge>
  );
};
