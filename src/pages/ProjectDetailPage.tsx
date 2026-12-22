import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Edit3, Plus, Trash2, Users } from 'lucide-react';
import type { Task } from '../types';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../hooks/useAuth';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { PriorityBadge, ProjectStatusBadge, TaskStatusBadge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ProjectModal } from '../components/projects/ProjectModal';
import { TaskModal } from '../components/tasks/TaskModal';
import { TaskDetailDrawer } from '../components/tasks/TaskDetailDrawer';
import { formatDate } from '../utils/format';

export const ProjectDetailPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const {
    getProjectById,
    getMemberById,
    getProjectProgress,
    tasks,
    deleteProject,
    deleteTask,
    pushToast,
  } = useAppData();
  const { user } = useAuth();

  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);

  const project = projectId ? getProjectById(projectId) : undefined;
  const projectTasks = useMemo(
    () => tasks.filter((t) => t.projectId === projectId),
    [tasks, projectId],
  );
  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;

  if (!project) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Project not found</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          This project may have been removed or the link is invalid.
        </p>
        <Button className="mt-5" onClick={() => navigate('/projects')}>
          Back to Projects
        </Button>
      </Card>
    );
  }

  const progress = getProjectProgress(project.id);
  const isOwner = project.ownerId === user?.uid;
  const lead = getMemberById(project.ownerId);
  const team = project.memberIds
    .map((id) => getMemberById(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const handleConfirmDeleteProject = async () => {
    setDeleting(true);
    try {
      await deleteProject(project.id);
      setConfirmDeleteProject(false);
      navigate('/projects');
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to delete project.',
        type: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmDeleteTask = async () => {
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

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
      </div>

      {/* Header card */}
      <Card className="p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="flex items-start gap-4">
            <span
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-sm"
              style={{ backgroundColor: project.color }}
            >
              {project.name.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {project.name}
                </h1>
                <ProjectStatusBadge status={project.status} />
                <PriorityBadge priority={project.priority ?? 'Medium'} />
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {project.description}
              </p>
              {project.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditProjectOpen(true)}>
              <Edit3 className="h-4 w-4" />
              Edit
            </Button>
            {isOwner && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmDeleteProject(true)}
                className="hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add Task
            </Button>
          </div>
        </div>

        {/* Summary stats */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Progress</p>
            <div className="mt-1.5 flex items-center gap-3">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${progress.percent}%`, backgroundColor: project.color }}
                />
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {progress.percent}%
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {progress.completed} of {progress.total} tasks completed
            </p>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Calendar className="h-3.5 w-3.5" /> Deadline
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {formatDate(project.deadline)}
            </p>
            <p className="mt-1 text-xs text-slate-500">Lead: {lead?.name ?? 'Unassigned'}</p>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Users className="h-3.5 w-3.5" /> Team ({team.length})
            </p>
            <div className="mt-1.5 flex -space-x-2">
              {team.map((m) => (
                <Avatar
                  key={m.id}
                  initials={m.avatarInitials}
                  src={m.photoURL}
                  gradient={m.avatarColor}
                  size="sm"
                  title={`${m.name} (${m.title})`}
                />
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Project tasks */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4.5 w-4.5 text-indigo-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Project Tasks ({projectTasks.length})
            </h2>
          </div>
          <Link
            to="/kanban"
            className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            View on Kanban
          </Link>
        </div>

        {projectTasks.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No tasks added to this project yet.
            </p>
            <Button
              size="sm"
              className="mt-3"
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
            >
              Add First Task
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3 font-medium">Task</th>
                  <th className="px-4 py-3 font-medium">Assignee</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium text-right">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {projectTasks.map((task) => {
                  const assignee = getMemberById(task.assignedTo);
                  return (
                    <tr
                      key={task.id}
                      onClick={() => setSelectedTaskId(task.id)}
                      className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white">
                        {task.title}
                      </td>
                      <td className="px-4 py-3.5">
                        {assignee ? (
                          <div className="flex items-center gap-2">
                            <Avatar
                              initials={assignee.avatarInitials}
                              src={assignee.photoURL}
                              gradient={assignee.avatarColor}
                              size="xs"
                            />
                            <span className="text-xs text-slate-600 dark:text-slate-300">
                              {assignee.name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="px-4 py-3.5">
                        <TaskStatusBadge status={task.status} />
                      </td>
                      <td className="px-6 py-3.5 text-right text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(task.dueDate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ProjectModal
        open={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        project={project}
      />
      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        task={editingTask}
        defaultProjectId={project.id}
      />
      <TaskDetailDrawer
        task={selectedTask}
        onClose={() => setSelectedTaskId(null)}
        onEdit={(task) => {
          setSelectedTaskId(null);
          setEditingTask(task);
          setTaskModalOpen(true);
        }}
        onDelete={(task) => setDeletingTask(task)}
      />

      <ConfirmDialog
        open={confirmDeleteProject}
        onClose={() => setConfirmDeleteProject(false)}
        onConfirm={handleConfirmDeleteProject}
        loading={deleting}
        title="Delete Project"
        description={`Are you sure you want to delete "${project.name}" and all ${projectTasks.length} associated task(s)?`}
        confirmLabel="Delete Project"
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleConfirmDeleteTask}
        loading={deleting}
        title="Delete Task"
        description={`Are you sure you want to delete "${deletingTask?.title}"?`}
        confirmLabel="Delete Task"
      />
    </div>
  );
};
