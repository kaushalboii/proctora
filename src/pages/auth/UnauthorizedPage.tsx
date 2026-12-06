import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/common/Logo';
import { useAuth } from '@/contexts/AuthContext';

export const UnauthorizedPage: React.FC = () => {
  const { user } = useAuth();
  const homePath = user?.role === 'admin' ? '/admin/dashboard' : user ? '/student/dashboard' : '/';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center">
      <Logo size="md" />
      <div className="mt-8 w-full max-w-md rounded-lg border border-slate-200 bg-white p-8 shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-red-50 text-red-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F2942]">Access Restricted (403)</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your current role does not have authorization to view this PROCTORA resource.
        </p>
        <Button asChild variant="primary" className="mt-6">
          <Link to={homePath}>
            <ArrowLeft className="h-4 w-4" />
            Return to Authorized Workspace
          </Link>
        </Button>
      </div>
    </div>
  );
};
