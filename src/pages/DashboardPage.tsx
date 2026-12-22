import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListTodo,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../hooks/useAuth';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { PriorityBadge, ProjectStatusBadge } from '../components/ui/Badge';
import { TaskModal } from '../components/tasks/TaskModal';
import { ProjectModal } from '../components/projects/ProjectModal';
import { getDueLabel } from '../utils/format';

export const DashboardPage: React.FC = () => {
  const {
    projects,
    tasks,
    activities,
    profile,
    dataError,
    getMemberById,
    getProjectById,
    getProjectProgress,
  } = useAppData();
  const { user, userProfile } = useAuth();
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);

  const stats = useMemo(() => {
    const totalTasks = tasks.length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const todo = tasks.filter((t) => t.status === 'To Do').length;
    const pending = totalTasks - completed;
    const completionRate = totalTasks === 0 ? 0 : Math.round((completed / totalTasks) * 100);
    return { totalTasks, completed, inProgress, todo, pending, completionRate };
  }, [tasks]);

  const upcomingDeadlines = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== 'Completed')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 5),
    [tasks],
  );

  const displayName = userProfile?.fullName || user?.displayName || profile.name;
  const firstName = displayName.split(' ')[0] || 'there';

  const kpis = [
    {
      label: 'Total Projects',
      value: projects.length,
      sub: `${projects.filter((p) => p.status === 'Active').length} active now`,
      icon: FolderKanban,
      iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
    },
    {
      label: 'Total Tasks',
      value: stats.totalTasks,
      sub: `${stats.inProgress} in progress`,
      icon: ListTodo,
      iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
    },
    {
      label: 'Completed Tasks',
      value: stats.completed,
      sub: `${stats.completionRate}% completion rate`,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    },
    {
      label: 'Pending Tasks',
      value: stats.pending,
      sub: `${stats.todo} waiting in To Do`,
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    },
  ];

  // SVG circular progress values
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (stats.completionRate / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Dashboard Overview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Here is what&rsquo;s happening across your projects and tasks today.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" onClick={() => setProjectModalOpen(true)}>
            <Plus className="h-4 w-4" />
            New Project
          </Button>
          <Button onClick={() => setTaskModalOpen(true)}>
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      {dataError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          Firestore sync error: {dataError}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon, iconBg }) => (
          <Card key={label} hover className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {value}
                </p>
              </div>
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
              {sub}
            </p>
          </Card>
        ))}
      </div>

      {/* Middle Row: Progress Visualization + Recent Projects */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Task Progress Visualization */}
        <Card className="flex flex-col p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Task Progress
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Overall workspace distribution
              </p>
            </div>
            <Link
              to="/kanban"
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Open board
            </Link>
          </div>

          <div className="my-6 flex items-center justify-center">
            <div className="relative h-36 w-36">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  strokeWidth="12"
                  className="stroke-slate-100 dark:stroke-slate-800"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="stroke-indigo-600 transition-all duration-700 dark:stroke-indigo-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-slate-900 dark:text-white">
                  {stats.completionRate}%
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">Complete</span>
              </div>
            </div>
          </div>

          <div className="mt-auto space-y-3">
            {[
              { label: 'Completed', count: stats.completed, color: 'bg-emerald-500' },
              { label: 'In Progress', count: stats.inProgress, color: 'bg-indigo-500' },
              { label: 'To Do', count: stats.todo, color: 'bg-slate-400 dark:bg-slate-600' },
            ].map((row) => {
              const pct = stats.totalTasks === 0 ? 0 : Math.round((row.count / stats.totalTasks) * 100);
              return (
                <div key={row.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {row.label}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Recent Projects */}
        <Card className="p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Projects
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track completion and status at a glance
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {projects.slice(0, 4).map((project) => {
              const progress = getProjectProgress(project.id);
              return (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4 transition-all hover:border-indigo-200 hover:bg-white sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/30 dark:hover:border-slate-700 dark:hover:bg-slate-800/60"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                      style={{ backgroundColor: project.color }}
                    >
                      {project.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {project.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {progress.completed} of {progress.total} tasks completed
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-28">
                      <div className="mb-1 flex justify-between text-[11px] font-medium text-slate-500">
                        <span>Progress</span>
                        <span className="text-slate-700 dark:text-slate-200">
                          {progress.percent}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${progress.percent}%`, backgroundColor: project.color }}
                        />
                      </div>
                    </div>
                    <ProjectStatusBadge status={project.status} />
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Bottom Row: Upcoming Deadlines + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4.5 w-4.5 text-indigo-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Upcoming Deadlines
              </h2>
            </div>
            <Link
              to="/calendar"
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Calendar
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {upcomingDeadlines.map((task) => {
              const due = getDueLabel(task.dueDate);
              const project = getProjectById(task.projectId);
              return (
                <div key={task.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {task.title}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {project?.name ?? 'General'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <PriorityBadge priority={task.priority} />
                    <span
                      className={`rounded-lg px-2 py-1 text-xs font-medium ${
                        due.urgent
                          ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {due.label}
                    </span>
                  </div>
                </div>
              );
            })}
            {upcomingDeadlines.length === 0 && (
              <p className="py-6 text-center text-sm text-slate-500">
                All caught up! No pending deadlines.
              </p>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4.5 w-4.5 text-emerald-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Activity
              </h2>
            </div>
            <Link
              to="/tasks"
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              All tasks
            </Link>
          </div>
          <div className="space-y-4">
            {activities.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No recent activity yet. Create a project or task to get started.
              </p>
            ) : (
              activities.slice(0, 5).map((item) => {
                const actor = getMemberById(item.userId);
                return (
                  <div key={item.id} className="flex items-start gap-3">
                    <Avatar
                      initials={actor?.avatarInitials ?? 'TF'}
                      src={actor?.photoURL}
                      gradient={actor?.avatarColor}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {actor?.name ?? 'Team member'}
                        </span>{' '}
                        {item.action}{' '}
                        <span className="font-medium text-slate-900 dark:text-white">
                          {item.description}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>

      <TaskModal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} />
      <ProjectModal open={projectModalOpen} onClose={() => setProjectModalOpen(false)} />
    </div>
  );
};
