import React from 'react';
import { Logo } from './Logo';

export const LoadingScreen: React.FC<{ message?: string }> = ({
  message = 'Verifying session and loading workspace...',
}) => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4">
      <Logo size="lg" />
      <div className="mt-6 flex items-center gap-3">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-[#2563EB]" />
        <p className="text-sm font-medium text-slate-600">{message}</p>
      </div>
    </div>
  );
};
