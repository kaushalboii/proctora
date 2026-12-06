import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/common/Logo';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center">
      <Logo size="md" />
      <div className="mt-8 w-full max-w-md rounded-lg border border-slate-200 bg-white p-8 shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-[#0F2942]">
          <FileQuestion className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F2942]">Page Not Found (404)</h1>
        <p className="mt-2 text-sm text-slate-600">
          The requested PROCTORA route does not exist or has been moved.
        </p>
        <Button asChild variant="primary" className="mt-6">
          <Link to="/">
            <ArrowLeft className="h-4 w-4" />
            Return Home
          </Link>
        </Button>
      </div>
    </div>
  );
};
