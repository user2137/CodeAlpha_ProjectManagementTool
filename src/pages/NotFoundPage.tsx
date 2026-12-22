import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const NotFoundPage: React.FC = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center dark:bg-[#090d16]">
    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
      <Compass className="h-8 w-8" />
    </div>
    <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
      Error 404
    </p>
    <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
      Page not found
    </h1>
    <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
      The page you&rsquo;re looking for doesn&rsquo;t exist or has been moved. Let&rsquo;s get you
      back to your workspace.
    </p>
    <Link to="/" className="mt-6">
      <Button size="lg">
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Button>
    </Link>
  </div>
);
