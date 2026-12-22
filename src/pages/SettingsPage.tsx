import React from 'react';
import { Bell, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAppData } from '../context/AppDataContext';
import { Card } from '../components/ui/Card';

interface ToggleProps {
  checked: boolean;
  onChange: () => void;
  label: string;
}

const ToggleSwitch: React.FC<ToggleProps> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
      checked ? 'bg-indigo-600 dark:bg-indigo-500' : 'bg-slate-300 dark:bg-slate-700'
    }`}
  >
    <span
      className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-5.5' : 'translate-x-1'
      }`}
    />
  </button>
);

export const SettingsPage: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const { settings, updateSettings, pushToast } = useAppData();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Customize your workspace appearance, layout density, and notifications. Preferences persist
          automatically in your browser.
        </p>
      </div>

      {/* Appearance */}
      <Card className="p-6">
        <div className="flex items-center gap-2.5">
          <Monitor className="h-5 w-5 text-indigo-500" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Appearance</h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer ${
              theme === 'light'
                ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20 dark:bg-indigo-500/10'
                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
            }`}
          >
            <Sun className="h-5 w-5 text-amber-500" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Light Mode</p>
              <p className="text-xs text-slate-500">Crisp high-contrast workspace</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer ${
              theme === 'dark'
                ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20 dark:bg-indigo-500/10'
                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
            }`}
          >
            <Moon className="h-5 w-5 text-indigo-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Dark Mode</p>
              <p className="text-xs text-slate-500">Comfortable low-light focus</p>
            </div>
          </button>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-5 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-white">Compact density</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reduce page padding to display more cards at once.
            </p>
          </div>
          <ToggleSwitch
            label="Toggle compact mode"
            checked={settings.compactMode}
            onChange={() => {
              updateSettings({ compactMode: !settings.compactMode });
              pushToast({ title: 'Layout preference updated', type: 'success' });
            }}
          />
        </div>
      </Card>

      {/* Notifications */}
      <Card className="p-6">
        <div className="flex items-center gap-2.5">
          <Bell className="h-5 w-5 text-emerald-500" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Notifications</h2>
        </div>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {[
            {
              key: 'emailNotifications' as const,
              title: 'Email notifications',
              desc: 'Receive updates when tasks are assigned or mentioned.',
            },
            {
              key: 'taskReminders' as const,
              title: 'Deadline reminders',
              desc: 'Get notified 24 hours before a task due date.',
            },
            {
              key: 'weeklyDigest' as const,
              title: 'Weekly progress digest',
              desc: 'Summary of completed tasks and team velocity every Monday.',
            },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between py-4 first:pt-2 last:pb-0">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">{item.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
              </div>
              <ToggleSwitch
                label={item.title}
                checked={settings[item.key]}
                onChange={() => {
                  updateSettings({ [item.key]: !settings[item.key] });
                  pushToast({ title: 'Notification setting saved', type: 'success' });
                }}
              />
            </div>
          ))}
        </div>
      </Card>

    </div>
  );
};
