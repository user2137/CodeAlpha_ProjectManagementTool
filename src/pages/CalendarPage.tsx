import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { PriorityBadge, TaskStatusBadge } from '../components/ui/Badge';
import { TaskModal } from '../components/tasks/TaskModal';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarPage: React.FC = () => {
  const { tasks, projects, getProjectById } = useAppData();
  const [cursor, setCursor] = useState(() => new Date(2026, 11, 1)); // Dec 2026 (matches sample data)
  const [selectedDate, setSelectedDate] = useState<string>('2026-12-26');
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateStr: string; day: number; inMonth: boolean }> = [];

    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const dt = new Date(year, month - 1, d);
      cells.push({
        dateStr: dt.toISOString().slice(0, 10),
        day: d,
        inMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ dateStr: `${year}-${mm}-${dd}`, day: d, inMonth: true });
    }

    while (cells.length % 7 !== 0) {
      const nextDay = cells.length - (firstDay + daysInMonth) + 1;
      const dt = new Date(year, month + 1, nextDay);
      cells.push({
        dateStr: dt.toISOString().slice(0, 10),
        day: nextDay,
        inMonth: false,
      });
    }
    return cells;
  }, [year, month]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, typeof tasks>();
    for (const t of tasks) {
      const list = map.get(t.dueDate) ?? [];
      list.push(t);
      map.set(t.dueDate, list);
    }
    return map;
  }, [tasks]);

  const deadlinesByDate = useMemo(() => {
    const map = new Map<string, typeof projects>();
    for (const p of projects) {
      const list = map.get(p.deadline) ?? [];
      list.push(p);
      map.set(p.deadline, list);
    }
    return map;
  }, [projects]);

  const selectedTasks = tasksByDate.get(selectedDate) ?? [];
  const selectedProjects = deadlinesByDate.get(selectedDate) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Visualize task due dates and project milestones by month.
          </p>
        </div>
        <Button onClick={() => setTaskModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Schedule Task
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Month Grid */}
        <Card className="overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">{monthLabel}</h2>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCursor(new Date(2026, 11, 1))}
              >
                Today
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-2.5">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {calendarDays.map((cell) => {
              const dayTasks = tasksByDate.get(cell.dateStr) ?? [];
              const dayProjects = deadlinesByDate.get(cell.dateStr) ?? [];
              const isSelected = cell.dateStr === selectedDate;
              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`min-h-[82px] border-b border-r border-slate-100 p-1.5 text-left align-top transition-colors cursor-pointer sm:min-h-[96px] sm:p-2 dark:border-slate-800/80 ${
                    cell.inMonth
                      ? 'bg-white hover:bg-slate-50 dark:bg-slate-900/40 dark:hover:bg-slate-800/50'
                      : 'bg-slate-50/70 text-slate-400 dark:bg-slate-950/60 dark:text-slate-600'
                  } ${isSelected ? 'ring-2 ring-inset ring-indigo-500 bg-indigo-50/40 dark:bg-indigo-500/10' : ''}`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                      isSelected
                        ? 'bg-indigo-600 text-white'
                        : cell.dateStr === '2026-12-22'
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                          : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {cell.day}
                  </span>

                  <div className="mt-1 space-y-1">
                    {dayProjects.map((p) => (
                      <div
                        key={p.id}
                        className="truncate rounded px-1 py-0.5 text-[10px] font-semibold text-white"
                        style={{ backgroundColor: p.color }}
                      >
                        {p.name}
                      </div>
                    ))}
                    {dayTasks.slice(0, 2).map((t) => (
                      <div
                        key={t.id}
                        className="truncate rounded bg-indigo-50 px-1 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                      >
                        {t.title}
                      </div>
                    ))}
                    {dayTasks.length > 2 && (
                      <p className="px-1 text-[10px] font-medium text-slate-400">
                        +{dayTasks.length - 2} more
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Selected Date Agenda */}
        <Card className="flex flex-col p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Selected Date
          </p>
          <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{selectedDate}</h3>

          <div className="mt-5 flex-1 space-y-4">
            {selectedProjects.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Project Milestones
                </p>
                <div className="space-y-2">
                  {selectedProjects.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: p.color }}
                        />
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {p.name}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">Project deadline</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Tasks Due ({selectedTasks.length})
              </p>
              {selectedTasks.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-xs text-slate-400 dark:border-slate-700">
                  No tasks scheduled for this date.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedTasks.map((t) => {
                    const project = getProjectById(t.projectId);
                    return (
                      <div
                        key={t.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {t.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {project?.name ?? 'General'}
                        </p>
                        <div className="mt-2.5 flex items-center gap-2">
                          <PriorityBadge priority={t.priority} />
                          <TaskStatusBadge status={t.status} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>

      <TaskModal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} />
    </div>
  );
};
