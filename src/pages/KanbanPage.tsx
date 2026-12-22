import React, { useMemo, useState } from 'react';
import { Calendar, Loader2, Plus, ArrowLeft, ArrowRight } from 'lucide-react';
import type { Task, TaskStatus } from '../types';
import { useAppData } from '../context/AppDataContext';
import { Button } from '../components/ui/Button';
import { PriorityBadge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { TaskModal } from '../components/tasks/TaskModal';
import { TaskDetailDrawer } from '../components/tasks/TaskDetailDrawer';
import { formatShortDate } from '../utils/format';

const COLUMNS: Array<{ status: TaskStatus; accent: string; dot: string; description: string }> = [
  {
    status: 'To Do',
    accent: 'border-t-slate-400',
    dot: 'bg-slate-400',
    description: 'Ready to be picked up',
  },
  {
    status: 'In Progress',
    accent: 'border-t-indigo-500',
    dot: 'bg-indigo-500',
    description: 'Actively being worked on',
  },
  {
    status: 'Completed',
    accent: 'border-t-emerald-500',
    dot: 'bg-emerald-500',
    description: 'Finished and verified',
  },
];

export const KanbanPage: React.FC = () => {
  const {
    tasks,
    projects,
    getProjectById,
    getMemberById,
    moveTaskStatus,
    deleteTask,
    globalSearch,
    loadingData,
    dataError,
    pushToast,
  } = useAppData();

  const [projectFilter, setProjectFilter] = useState('All');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('To Do');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    setDeleting(true);
    try {
      await deleteTask(deletingTask.id);
      setDeletingTask(null);
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to delete task.',
        type: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const q = globalSearch.trim().toLowerCase();

  const filteredTasks = useMemo(
    () =>
      tasks.filter((t) => {
        const matchesProject = projectFilter === 'All' || t.projectId === projectFilter;
        const matchesSearch = !q || t.title.toLowerCase().includes(q);
        return matchesProject && matchesSearch;
      }),
    [tasks, projectFilter, q],
  );

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;

  const openCreateInColumn = (status: TaskStatus) => {
    setEditingTask(null);
    setDefaultStatus(status);
    setModalOpen(true);
  };

  const handleDrop = (status: TaskStatus) => {
    if (draggedTaskId) {
      moveTaskStatus(draggedTaskId, status);
    }
    setDraggedTaskId(null);
    setDragOverCol(null);
  };

  const stepStatus = (task: Task, dir: -1 | 1, e: React.MouseEvent) => {
    e.stopPropagation();
    const order: TaskStatus[] = ['To Do', 'In Progress', 'Completed'];
    const idx = order.indexOf(task.status);
    const next = order[idx + dir];
    if (next) moveTaskStatus(task.id, next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Kanban Board
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Drag and drop tasks across columns or use quick arrows to update status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="All">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <Button onClick={() => openCreateInColumn('To Do')}>
            <Plus className="h-4 w-4" />
            Add Task
          </Button>
        </div>
      </div>

      {dataError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          Failed to sync Kanban board: {dataError}
        </div>
      )}

      {/* 3-Column Board */}
      {loadingData ? (
        <div className="flex items-center justify-center py-16 text-sm text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-500" />
          Loading Kanban board from Firestore...
        </div>
      ) : (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {COLUMNS.map((col, colIndex) => {
          const columnTasks = filteredTasks.filter((t) => t.status === col.status);
          const isOver = dragOverCol === col.status;

          return (
            <div
              key={col.status}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(col.status);
              }}
              onDragLeave={() => setDragOverCol((prev) => (prev === col.status ? null : prev))}
              onDrop={() => handleDrop(col.status)}
              className={`flex min-h-[420px] flex-col rounded-2xl border border-t-4 bg-slate-100/70 p-3.5 transition-all dark:bg-slate-900/60 ${
                col.accent
              } ${
                isOver
                  ? 'border-indigo-400 ring-2 ring-indigo-500/20 dark:border-indigo-500'
                  : 'border-slate-200/80 dark:border-slate-800'
              }`}
            >
              {/* Column header */}
              <div className="mb-3 flex items-center justify-between px-1">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {col.status}
                    </h2>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-xs dark:bg-slate-800 dark:text-slate-300">
                      {columnTasks.length}
                    </span>
                  </div>
                  <p className="mt-0.5 pl-4.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {col.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateInColumn(col.status)}
                  title={`Add task to ${col.status}`}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {/* Cards */}
              <div className="flex flex-1 flex-col gap-3">
                {columnTasks.map((task) => {
                  const project = getProjectById(task.projectId);
                  const assignee = getMemberById(task.assignedTo);

                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={() => setDraggedTaskId(task.id)}
                      onDragEnd={() => {
                        setDraggedTaskId(null);
                        setDragOverCol(null);
                      }}
                      onClick={() => setSelectedTaskId(task.id)}
                      className={`group cursor-pointer rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-600 ${
                        draggedTaskId === task.id ? 'opacity-50 scale-[0.98]' : ''
                      }`}
                    >
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: project?.color ?? '#6366f1' }}
                          />
                          <span className="truncate">{project?.name ?? 'General'}</span>
                        </span>
                        <PriorityBadge priority={task.priority} />
                      </div>

                      <h3 className="text-sm font-semibold leading-snug text-slate-900 dark:text-white">
                        {task.title}
                      </h3>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          {assignee && (
                            <Avatar
                              initials={assignee.avatarInitials}
                              src={assignee.photoURL}
                              gradient={assignee.avatarColor}
                              size="xs"
                              title={assignee.name}
                            />
                          )}
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                            <Calendar className="h-3 w-3" />
                            {formatShortDate(task.dueDate)}
                          </span>
                        </div>

                        {/* Quick move controls for accessibility & touch */}
                        <div className="flex items-center gap-0.5 opacity-80 transition-opacity group-hover:opacity-100">
                          {colIndex > 0 && (
                            <button
                              type="button"
                              onClick={(e) => stepStatus(task, -1, e)}
                              title="Move left"
                              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <ArrowLeft className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {colIndex < COLUMNS.length - 1 && (
                            <button
                              type="button"
                              onClick={(e) => stepStatus(task, 1, e)}
                              title="Move right"
                              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {columnTasks.length === 0 && (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center dark:border-slate-700">
                    <p className="text-xs font-medium text-slate-400">Drop a task here</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      )}

      <TaskModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        task={editingTask}
        defaultStatus={defaultStatus}
      />
      <TaskDetailDrawer
        task={selectedTask}
        onClose={() => setSelectedTaskId(null)}
        onEdit={(task) => {
          setSelectedTaskId(null);
          setEditingTask(task);
          setModalOpen(true);
        }}
        onDelete={(task) => setDeletingTask(task)}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Task"
        description={`Are you sure you want to delete "${deletingTask?.title}"?`}
        confirmLabel="Delete Task"
      />
    </div>
  );
};
