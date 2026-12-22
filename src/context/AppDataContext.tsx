import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  query,
  Timestamp,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/api';
import type {
  ActivityItem,
  AppSettings,
  Priority,
  Project,
  ProjectStatus,
  Task,
  TaskStatus,
  TeamMember,
  ToastMessage,
  UserProfile,
} from '../types';

const STORAGE_KEY_SETTINGS = 'taskflow_settings';
const STORAGE_KEY_SIDEBAR = 'taskflow_sidebar_collapsed';

const DEFAULT_SETTINGS: AppSettings = {
  compactMode: false,
  emailNotifications: true,
  taskReminders: true,
  weeklyDigest: false,
  defaultView: 'dashboard',
};

const DEFAULT_WORKSPACE_PROFILE: UserProfile = {
  name: 'TaskFlow User',
  email: '',
  title: 'Workspace Member',
  department: 'Engineering',
  bio: '',
  location: 'Remote',
  avatarInitials: 'TF',
  avatarColor: 'from-indigo-500 to-violet-600',
};

const AVATAR_GRADIENTS = [
  'from-indigo-500 to-violet-600',
  'from-emerald-500 to-teal-600',
  'from-rose-500 to-pink-600',
  'from-amber-500 to-orange-600',
  'from-sky-500 to-blue-600',
  'from-purple-500 to-fuchsia-600',
];

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase() ?? '')
      .join('') || 'TF'
  );
}

function getGradientForUid(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash * 31 + uid.charCodeAt(i)) % AVATAR_GRADIENTS.length;
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

function toIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function mapDocToProject(id: string, data: DocumentData): Project {
  return {
    id,
    name: typeof data.name === 'string' ? data.name : '',
    description: typeof data.description === 'string' ? data.description : '',
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    memberIds: Array.isArray(data.memberIds) ? data.memberIds : [],
    status: (data.status as ProjectStatus) || 'Active',
    priority: (data.priority as Priority) || 'Medium',
    color: typeof data.color === 'string' ? data.color : '#6366f1',
    startDate: typeof data.startDate === 'string' ? data.startDate : '',
    deadline: typeof data.deadline === 'string' ? data.deadline : '',
    tags: Array.isArray(data.tags) ? data.tags : [],
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function mapDocToTask(id: string, data: DocumentData): Task {
  return {
    id,
    title: typeof data.title === 'string' ? data.title : '',
    description: typeof data.description === 'string' ? data.description : '',
    projectId: typeof data.projectId === 'string' ? data.projectId : '',
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    assignedTo: typeof data.assignedTo === 'string' ? data.assignedTo : '',
    status: (data.status as TaskStatus) || 'To Do',
    priority: (data.priority as Priority) || 'Medium',
    dueDate: typeof data.dueDate === 'string' ? data.dueDate : '',
    tags: Array.isArray(data.tags) ? data.tags : [],
    estimatedHours: typeof data.estimatedHours === 'number' ? data.estimatedHours : undefined,
    subtasks: Array.isArray(data.subtasks) ? data.subtasks : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function mapDocToActivity(id: string, data: DocumentData): ActivityItem {
  return {
    id,
    userId: typeof data.userId === 'string' ? data.userId : '',
    projectId: typeof data.projectId === 'string' ? data.projectId : null,
    taskId: typeof data.taskId === 'string' ? data.taskId : null,
    memberIds: Array.isArray(data.memberIds) ? data.memberIds : [],
    action: typeof data.action === 'string' ? data.action : '',
    description: typeof data.description === 'string' ? data.description : '',
    createdAt: toIso(data.createdAt),
  };
}

export interface CreateProjectInput {
  name: string;
  description: string;
  status: ProjectStatus;
  priority: Priority;
  color: string;
  startDate?: string;
  deadline: string;
  memberIds: string[];
  tags: string[];
}

export interface CreateTaskInput {
  title: string;
  description: string;
  projectId: string;
  assignedTo: string;
  priority: Priority;
  status: TaskStatus;
  dueDate: string;
  tags: string[];
  estimatedHours?: number;
}

interface AppDataContextValue {
  projects: Project[];
  tasks: Task[];
  members: TeamMember[];
  activities: ActivityItem[];
  profile: UserProfile;
  settings: AppSettings;
  sidebarCollapsed: boolean;
  globalSearch: string;
  toasts: ToastMessage[];
  loadingData: boolean;
  dataError: string | null;
  setGlobalSearch: (q: string) => void;
  toggleSidebarCollapsed: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  addProject: (project: CreateProjectInput) => Promise<Project>;
  updateProject: (id: string, patch: Partial<CreateProjectInput>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  addTask: (task: CreateTaskInput) => Promise<Task>;
  updateTask: (
    id: string,
    patch: Partial<CreateTaskInput> & { subtasks?: Task['subtasks'] },
  ) => Promise<void>;
  moveTaskStatus: (id: string, status: TaskStatus) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  getProjectById: (id: string) => Project | undefined;
  getMemberById: (id: string) => TeamMember | undefined;
  getProjectProgress: (projectId: string) => { completed: number; total: number; percent: number };
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppDataContext = createContext<AppDataContextValue | undefined>(undefined);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, userProfile } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile>(DEFAULT_WORKSPACE_PROFILE);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
      return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEY_SIDEBAR) === 'true';
  });

  useEffect(() => {
    if (userProfile || user) {
      const name = userProfile?.fullName || user?.displayName || 'TaskFlow User';
      const email = userProfile?.email || user?.email || '';
      setProfile((prev) => ({
        ...prev,
        name,
        email,
        avatarInitials: getInitials(name),
      }));
    }
  }, [user, userProfile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SIDEBAR, String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Real-time Firestore subscriptions for users, projects, and activities
  useEffect(() => {
    if (!user || !db) {
      setProjects([]);
      setTasks([]);
      setMembers([]);
      setActivities([]);
      setLoadingData(false);
      setDataError(null);
      return;
    }

    setLoadingData(true);
    setDataError(null);

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const loaded: TeamMember[] = snap.docs.map((doc) => {
          const data = doc.data();
          const uid = typeof data.uid === 'string' ? data.uid : doc.id;
          const name = typeof data.fullName === 'string' ? data.fullName : 'TaskFlow User';
          const email = typeof data.email === 'string' ? data.email : '';
          const role =
            data.role === 'Owner' || data.role === 'Admin' || data.role === 'Member' || data.role === 'Viewer'
              ? data.role
              : uid === user.uid
                ? 'Owner'
                : 'Member';
          const title =
            typeof data.title === 'string' && data.title.trim()
              ? data.title
              : uid === user.uid
                ? 'Team Leader'
                : 'Collaborator';
          const department =
            typeof data.department === 'string' && data.department.trim()
              ? data.department
              : 'Workspace';
          const status =
            data.status === 'Online' || data.status === 'Away' || data.status === 'Offline'
              ? data.status
              : uid === user.uid
                ? 'Online'
                : 'Offline';
          return {
            id: uid,
            name,
            email,
            photoURL: typeof data.photoURL === 'string' ? data.photoURL : '',
            role,
            title,
            department,
            avatarInitials: getInitials(name),
            avatarColor: getGradientForUid(uid),
            status,
            joinedDate: toIso(data.createdAt).slice(0, 10),
          };
        });
        setMembers(loaded);
      },
      (err) => {
        console.error('[Firestore users listener]', err);
      },
    );

    const projectsQuery = query(
      collection(db, 'projects'),
      where('memberIds', 'array-contains', user.uid),
    );

    const unsubProjects = onSnapshot(
      projectsQuery,
      (snap) => {
        const loaded = snap.docs
          .map((doc) => mapDocToProject(doc.id, doc.data()))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setProjects(loaded);
        setLoadingData(false);
      },
      (err) => {
        console.error('[Firestore projects listener]', err);
        setDataError(err.message);
        setLoadingData(false);
      },
    );

    const activitiesQuery = query(
      collection(db, 'activities'),
      where('memberIds', 'array-contains', user.uid),
    );

    const unsubActivities = onSnapshot(
      activitiesQuery,
      (snap) => {
        const loaded = snap.docs
          .map((doc) => mapDocToActivity(doc.id, doc.data()))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 25);
        setActivities(loaded);
      },
      (err) => {
        console.error('[Firestore activities listener]', err);
      },
    );

    return () => {
      unsubUsers();
      unsubProjects();
      unsubActivities();
    };
  }, [user]);

  // Real-time Firestore listener for tasks scoped to the user's authorized projects
  const projectIdsKey = projects.map((p) => p.id).sort().join(',');
  useEffect(() => {
    if (!user || !db) {
      setTasks([]);
      return;
    }

    const ids = projectIdsKey ? projectIdsKey.split(',') : [];
    if (ids.length === 0) {
      setTasks([]);
      return;
    }

    const chunks: string[][] = [];
    for (let i = 0; i < ids.length; i += 30) {
      chunks.push(ids.slice(i, i + 30));
    }

    const tasksByChunk = new Map<number, Task[]>();
    const unsubs = chunks.map((chunk, chunkIdx) => {
      const q = query(collection(db!, 'tasks'), where('projectId', 'in', chunk));
      return onSnapshot(
        q,
        (snap) => {
          tasksByChunk.set(
            chunkIdx,
            snap.docs.map((doc) => mapDocToTask(doc.id, doc.data())),
          );
          const merged = Array.from(tasksByChunk.values())
            .flat()
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
          setTasks(merged);
        },
        (err) => {
          console.error('[Firestore tasks listener]', err);
          setDataError(err.message);
        },
      );
    });

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [user, projectIdsKey]);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
      pushToast({ title: 'Settings saved', type: 'success' });
    },
    [pushToast],
  );

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => {
      const nextName = patch.name ?? prev.name;
      return {
        ...prev,
        ...patch,
        avatarInitials: getInitials(nextName),
      };
    });
  }, []);

  const addProject = useCallback(
    async (input: CreateProjectInput): Promise<Project> => {
      const res = await api.post<{ success: boolean; project: Project }>('/projects', input);
      pushToast({
        title: 'Project created',
        description: `"${res.project.name}" is now active.`,
        type: 'success',
      });
      return res.project;
    },
    [pushToast],
  );

  const updateProject = useCallback(
    async (id: string, patch: Partial<CreateProjectInput>): Promise<void> => {
      await api.patch<{ success: boolean; project: Project }>(`/projects/${id}`, patch);
      pushToast({ title: 'Project updated', type: 'success' });
    },
    [pushToast],
  );

  const deleteProject = useCallback(
    async (id: string): Promise<void> => {
      const res = await api.delete<{
        success: boolean;
        deletedProjectId: string;
        deletedTaskCount: number;
      }>(`/projects/${id}`);
      pushToast({
        title: 'Project deleted',
        description:
          res.deletedTaskCount > 0
            ? `Removed project and ${res.deletedTaskCount} associated task(s).`
            : undefined,
        type: 'info',
      });
    },
    [pushToast],
  );

  const addTask = useCallback(
    async (input: CreateTaskInput): Promise<Task> => {
      const res = await api.post<{ success: boolean; task: Task }>('/tasks', input);
      pushToast({
        title: 'Task created',
        description: `"${res.task.title}" added to ${res.task.status}.`,
        type: 'success',
      });
      return res.task;
    },
    [pushToast],
  );

  const updateTask = useCallback(
    async (
      id: string,
      patch: Partial<CreateTaskInput> & { subtasks?: Task['subtasks'] },
    ): Promise<void> => {
      await api.patch<{ success: boolean; task: Task }>(`/tasks/${id}`, patch);
      pushToast({ title: 'Task updated', type: 'success' });
    },
    [pushToast],
  );

  const moveTaskStatus = useCallback(
    async (id: string, status: TaskStatus): Promise<void> => {
      const existing = tasks.find((t) => t.id === id);
      if (!existing || existing.status === status) return;

      const previousStatus = existing.status;
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));

      try {
        await api.patch<{ success: boolean; task: Task }>(`/tasks/${id}`, { status });
        pushToast({
          title: `Moved to ${status}`,
          description: existing.title,
          type: status === 'Completed' ? 'success' : 'info',
        });
      } catch (err) {
        setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: previousStatus } : t)));
        pushToast({
          title: 'Failed to update status',
          description: err instanceof Error ? err.message : 'Please try again.',
          type: 'error',
        });
        throw err;
      }
    },
    [tasks, pushToast],
  );

  const deleteTask = useCallback(
    async (id: string): Promise<void> => {
      await api.delete<{ success: boolean; deletedTaskId: string }>(`/tasks/${id}`);
      pushToast({ title: 'Task deleted', type: 'info' });
    },
    [pushToast],
  );

  const getProjectById = useCallback(
    (id: string) => projects.find((p) => p.id === id),
    [projects],
  );

  const getMemberById = useCallback(
    (id: string) => members.find((m) => m.id === id),
    [members],
  );

  const getProjectProgress = useCallback(
    (projectId: string) => {
      const projectTasks = tasks.filter((t) => t.projectId === projectId);
      const total = projectTasks.length;
      const completed = projectTasks.filter((t) => t.status === 'Completed').length;
      const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
      return { completed, total, percent };
    },
    [tasks],
  );

  return (
    <AppDataContext.Provider
      value={{
        projects,
        tasks,
        members,
        activities,
        profile,
        settings,
        sidebarCollapsed,
        globalSearch,
        toasts,
        loadingData,
        dataError,
        setGlobalSearch,
        toggleSidebarCollapsed,
        updateSettings,
        updateProfile,
        addProject,
        updateProject,
        deleteProject,
        addTask,
        updateTask,
        moveTaskStatus,
        deleteTask,
        getProjectById,
        getMemberById,
        getProjectProgress,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
};

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider');
  return ctx;
}
