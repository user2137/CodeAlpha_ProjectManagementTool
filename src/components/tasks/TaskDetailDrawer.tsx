import React, { useEffect } from 'react';
import { Calendar, Clock, Edit3, FolderKanban, Tag, Trash2, X, CheckCircle2, Circle } from 'lucide-react';
import type { Task, TaskStatus } from '../../types';
import { useAppData } from '../../context/AppDataContext';
import { PriorityBadge, TaskStatusBadge } from '../ui/Badge';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { formatDate } from '../../utils/format';

interface TaskDetailDrawerProps {
  task: Task | null;
  onClose: () => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

const STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Completed'];

export const TaskDetailDrawer: React.FC<TaskDetailDrawerProps> = ({
  task,
  onClose,
  onEdit,
  onDelete,
}) => {
  const { getProjectById, getMemberById, moveTaskStatus, updateTask } = useAppData();

  useEffect(() => {
    if (!task) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [task, onClose]);

  if (!task) return null;

  const project = getProjectById(task.projectId);
  const assignee = getMemberById(task.assignedTo);

  const toggleSubtask = (subId: string) => {
    const next = (task.subtasks ?? []).map((s) =>
      s.id === subId ? { ...s, completed: !s.completed } : s,
    );
    updateTask(task.id, { subtasks: next });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl animate-slide-in-right dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <TaskStatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => onEdit(task)} title="Edit task">
              <Edit3 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                onDelete(task);
                onClose();
              }}
              title="Delete task"
              className="hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close drawer">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {task.title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {task.description || 'No description provided for this task.'}
            </p>
          </div>

          {/* Quick status switcher */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quick Move Status
            </p>
            <div className="grid grid-cols-3 gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => moveTaskStatus(task.id, s)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition-all cursor-pointer ${
                    task.status === s
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Metadata grid */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <FolderKanban className="h-4 w-4" /> Project
              </span>
              <span className="font-medium text-slate-900 dark:text-white">
                {project?.name ?? 'Unassigned'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Assignee</span>
              {assignee ? (
                <span className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
                  <Avatar
                    initials={assignee.avatarInitials}
                    src={assignee.photoURL}
                    gradient={assignee.avatarColor}
                    size="xs"
                  />
                  {assignee.name}
                </span>
              ) : (
                <span className="text-slate-400">Unassigned</span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <Calendar className="h-4 w-4" /> Due date
              </span>
              <span className="font-medium text-slate-900 dark:text-white">
                {formatDate(task.dueDate)}
              </span>
            </div>
            {task.estimatedHours && (
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <Clock className="h-4 w-4" /> Estimate
                </span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {task.estimatedHours} hrs
                </span>
              </div>
            )}
          </div>

          {/* Subtasks */}
          {task.subtasks && task.subtasks.length > 0 && (
            <div>
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Checklist ({task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length})
              </p>
              <div className="space-y-2">
                {task.subtasks.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => toggleSubtask(sub.id)}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:hover:bg-slate-800/60"
                  >
                    {sub.completed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                    )}
                    <span
                      className={
                        sub.completed
                          ? 'line-through text-slate-400'
                          : 'text-slate-700 dark:text-slate-200'
                      }
                    >
                      {sub.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tags */}
          {task.tags.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Tag className="h-3.5 w-3.5" /> Tags
              </p>
              <div className="flex flex-wrap gap-1.5">
                {task.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
