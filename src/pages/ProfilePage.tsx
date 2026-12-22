import React, { useEffect, useState } from 'react';
import { Briefcase, Camera, Loader2, Mail, MapPin, Save, ShieldCheck } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../hooks/useAuth';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';

export const ProfilePage: React.FC = () => {
  const { profile, updateProfile, pushToast, tasks, projects } = useAppData();
  const { user, userProfile, updateUserProfile } = useAuth();

  const authName = userProfile?.fullName || user?.displayName || profile.name;
  const authEmail = userProfile?.email || user?.email || profile.email;
  const authPhoto = userProfile?.photoURL || user?.photoURL || '';

  const [name, setName] = useState(authName);
  const [photoURL, setPhotoURL] = useState(authPhoto);
  const [title, setTitle] = useState(profile.title);
  const [department, setDepartment] = useState(profile.department);
  const [location, setLocation] = useState(profile.location);
  const [bio, setBio] = useState(profile.bio);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setName(authName);
    setPhotoURL(authPhoto);
  }, [authName, authPhoto]);

  const myTasks = tasks.filter((t) => t.assignedTo === user?.uid);
  const myCompleted = myTasks.filter((t) => t.status === 'Completed').length;

  const initials =
    authName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || profile.avatarInitials;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    const trimmedPhoto = photoURL.trim();
    if (trimmedPhoto) {
      try {
        new URL(trimmedPhoto);
      } catch {
        setError('Photo URL must be a valid URL (e.g., https://...).');
        return;
      }
    }

    setError('');
    setSaving(true);
    try {
      await updateUserProfile({
        fullName: name.trim(),
        photoURL: trimmedPhoto,
      });

      updateProfile({
        name: name.trim(),
        email: authEmail,
        title: title.trim(),
        department: department.trim(),
        location: location.trim(),
        bio: bio.trim(),
      });

      pushToast({
        title: 'Profile updated',
        description: 'Your Firebase profile has been saved.',
        type: 'success',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update profile.';
      setError(msg);
      pushToast({
        title: 'Update failed',
        description: msg,
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your Firebase account profile and workspace details.
        </p>
      </div>

      {/* Header card */}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600" />
        <div className="px-6 pb-6">
          <div className="-mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex items-end gap-4">
              <Avatar
                initials={initials}
                src={authPhoto}
                gradient={profile.avatarColor}
                size="lg"
                status="Online"
              />
              <div className="pb-1">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">{authName}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {title || profile.title} · {department || profile.department}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {location || profile.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" />
                {authEmail}
              </span>
              <span className="inline-flex items-center gap-1">
                <Briefcase className="h-3.5 w-3.5" />
                {projects.length} projects
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4 rounded-xl bg-slate-50 p-4 text-center dark:bg-slate-800/50">
            <div>
              <p className="text-xl font-bold text-slate-900 dark:text-white">{myTasks.length}</p>
              <p className="text-xs text-slate-500">Assigned to you</p>
            </div>
            <div>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {myCompleted}
              </p>
              <p className="text-xs text-slate-500">Completed</p>
            </div>
            <div>
              <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                {projects.filter((p) => p.status === 'Active').length}
              </p>
              <p className="text-xs text-slate-500">Active Projects</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Edit form */}
      <Card className="p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Personal Details
          </h3>
          {user && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              UID: {user.uid.slice(0, 8)}...
            </span>
          )}
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Full name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Email address
              </label>
              <input
                type="email"
                value={authEmail}
                disabled
                className="h-10 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
              <Camera className="h-3.5 w-3.5 text-slate-400" />
              Profile photo URL
            </label>
            <input
              type="url"
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Job title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Profile
                </>
              )}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
