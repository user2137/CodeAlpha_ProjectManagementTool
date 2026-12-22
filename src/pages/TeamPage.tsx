import React, { useMemo, useState } from 'react';
import { Mail, Search, Shield, Users } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../hooks/useAuth';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

export const TeamPage: React.FC = () => {
  const { members, tasks, projects } = useAppData();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterScope, setFilterScope] = useState<'all' | 'shared'>('all');

  const sharedCollaboratorIds = useMemo(() => {
    const ids = new Set<string>();
    for (const p of projects) {
      ids.add(p.ownerId);
      for (const mId of p.memberIds) ids.add(mId);
    }
    return ids;
  }, [projects]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      const matchesScope = filterScope === 'all' || sharedCollaboratorIds.has(m.id);
      const matchesSearch =
        !q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q);
      return matchesScope && matchesSearch;
    });
  }, [members, filterScope, sharedCollaboratorIds, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Team Members
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Registered TaskFlow users available for project collaboration ({members.length} registered).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setFilterScope('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                filterScope === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              All Users
            </button>
            <button
              type="button"
              onClick={() => setFilterScope('shared')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                filterScope === 'shared'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              My Project Teams
            </button>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter members..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {filteredMembers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No team members match your filter"
          description="Try clearing your search filter or switching to All Users."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredMembers.map((member) => {
            const assignedCount = tasks.filter((t) => t.assignedTo === member.id).length;
            const completedCount = tasks.filter(
              (t) => t.assignedTo === member.id && t.status === 'Completed',
            ).length;
            const isCurrentUser = member.id === user?.uid;

            return (
              <Card key={member.id} hover className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      initials={member.avatarInitials}
                      src={member.photoURL}
                      gradient={member.avatarColor}
                      size="md"
                      status={member.status}
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {member.name} {isCurrentUser && <span className="text-xs font-normal text-indigo-500">(You)</span>}
                      </h3>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {member.title}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Badge variant={member.role === 'Owner' || isCurrentUser ? 'indigo' : 'sky'}>
                    <Shield className="mr-1 h-3 w-3" />
                    {member.role === 'Owner' || isCurrentUser ? 'Team Leader' : member.role}
                  </Badge>
                  <Badge variant="slate">{member.department}</Badge>
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{member.email}</span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3.5 text-center dark:border-slate-800">
                  <div className="rounded-xl bg-slate-50 py-2 dark:bg-slate-800/50">
                    <p className="text-base font-bold text-slate-900 dark:text-white">
                      {assignedCount}
                    </p>
                    <p className="text-[11px] text-slate-500">Assigned</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 py-2 dark:bg-slate-800/50">
                    <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                      {completedCount}
                    </p>
                    <p className="text-[11px] text-slate-500">Completed</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
