import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Edit3, Trash2, ArrowUpRight } from 'lucide-react';
import type { Project } from '../../types';
import { useAppData } from '../../context/AppDataContext';
import { Card } from '../ui/Card';
import { PriorityBadge, ProjectStatusBadge } from '../ui/Badge';
import { Avatar } from '../ui/Avatar';
import { useAuth } from '../../hooks/useAuth';
import { formatDate } from '../../utils/format';

interface ProjectCardProps {
  project: Project;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, onEdit, onDelete }) => {
  const { getProjectProgress, getMemberById } = useAppData();
  const { user } = useAuth();
  const isOwner = project.ownerId === user?.uid;
  const progress = getProjectProgress(project.id);
  const visibleMembers = project.memberIds
    .map((id) => getMemberById(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  return (
    <Card hover className="group flex flex-col overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white shadow-sm"
            style={{ backgroundColor: project.color }}
          >
            {project.name.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0">
            <Link
              to={`/projects/${project.id}`}
              className="flex items-center gap-1 text-base font-semibold text-slate-900 transition-colors hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
            >
              <span className="truncate">{project.name}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <ProjectStatusBadge status={project.status} />
              <PriorityBadge priority={project.priority ?? 'Medium'} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(project)}
            title="Edit project"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          {isOwner && (
            <button
              type="button"
              onClick={() => onDelete(project)}
              title="Delete project"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <p className="mt-3.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        {project.description}
      </p>

      {/* Progress */}
      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-300">
            Progress ({progress.completed}/{progress.total} tasks)
          </span>
          <span className="font-semibold text-slate-900 dark:text-white">{progress.percent}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${progress.percent}%`, backgroundColor: project.color }}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-slate-800">
        <div className="flex -space-x-2">
          {visibleMembers.slice(0, 4).map((m) => (
            <Avatar
              key={m.id}
              initials={m.avatarInitials}
              src={m.photoURL}
              gradient={m.avatarColor}
              size="xs"
              title={m.name}
            />
          ))}
          {visibleMembers.length > 4 && (
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-600 ring-2 ring-white dark:bg-slate-700 dark:text-slate-200 dark:ring-slate-900">
              +{visibleMembers.length - 4}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Calendar className="h-3.5 w-3.5" />
          <span>{formatDate(project.deadline)}</span>
        </div>
      </div>
    </Card>
  );
};
