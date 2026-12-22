import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ToastContainer } from '../ui/Toast';
import { TaskModal } from '../tasks/TaskModal';
import { useAppData } from '../../context/AppDataContext';
import { cn } from '../../utils/format';

export const AppLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickTaskOpen, setQuickTaskOpen] = useState(false);
  const { settings } = useAppData();

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenMobileMenu={() => setMobileOpen(true)}
          onQuickCreateTask={() => setQuickTaskOpen(true)}
        />
        <main
          className={cn(
            'w-full flex-1 animate-fade-in',
            settings.compactMode ? 'p-4 sm:p-5' : 'p-4 sm:p-6',
          )}
        >
          <Outlet />
        </main>
      </div>

      <TaskModal open={quickTaskOpen} onClose={() => setQuickTaskOpen(false)} />
      <ToastContainer />
    </div>
  );
};
