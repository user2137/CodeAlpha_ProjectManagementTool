import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { cn } from '../../utils/format';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useAppData();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex w-full max-w-xs flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error' || toast.type === 'warning'
              ? AlertCircle
              : Info;
        const accent =
          toast.type === 'success'
            ? 'text-emerald-500'
            : toast.type === 'error'
              ? 'text-rose-500'
              : toast.type === 'warning'
                ? 'text-amber-500'
                : 'text-indigo-500';
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200 bg-white/95 p-3.5 shadow-lg backdrop-blur animate-slide-in-right dark:border-slate-700 dark:bg-slate-900/95"
          >
            <Icon className={cn('mt-0.5 h-4.5 w-4.5 shrink-0', accent)} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900 dark:text-white">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-600 cursor-pointer dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
