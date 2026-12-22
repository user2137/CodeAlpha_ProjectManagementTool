export type Priority = 'Low' | 'Medium' | 'High';

export type TaskStatus = 'To Do' | 'In Progress' | 'Completed';

export type ProjectStatus = 'Planning' | 'Active' | 'On Hold' | 'Completed';

export type TeamRole = 'Owner' | 'Admin' | 'Member' | 'Viewer';

export interface TeamMember {
  id: string; // Firebase UID
  name: string;
  email: string;
  photoURL?: string;
  role: TeamRole;
  title: string;
  department: string;
  avatarInitials: string;
  avatarColor: string;
  status: 'Online' | 'Away' | 'Offline';
  joinedDate: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  memberIds: string[];
  status: ProjectStatus;
  priority: Priority;
  color: string;
  startDate: string;
  deadline: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string;
  ownerId: string;
  assignedTo: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: string;
  tags: string[];
  estimatedHours?: number;
  subtasks?: { id: string; title: string; completed: boolean }[];
  createdAt: string;
  updatedAt: string;
}

export interface ActivityItem {
  id: string;
  userId: string;
  projectId: string | null;
  taskId: string | null;
  memberIds: string[];
  action: string;
  description: string;
  createdAt: string;
}

export interface UserProfile {
  name: string;
  email: string;
  title: string;
  department: string;
  bio: string;
  location: string;
  avatarInitials: string;
  avatarColor: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

export interface AppSettings {
  compactMode: boolean;
  emailNotifications: boolean;
  taskReminders: boolean;
  weeklyDigest: boolean;
  defaultView: 'dashboard' | 'kanban' | 'tasks';
}
