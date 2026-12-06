import React, { useState } from 'react';
import { ShieldCheck, Server, KeyRound } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import { authService } from '@/services/auth/authService';
import { DEPARTMENTS } from '@/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export const AdminSettingsPage: React.FC = () => {
  const { user, backendMode, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [department, setDepartment] = useState(user?.department ?? DEPARTMENTS[0]);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await authService.updateOwnProfile(user.uid, { fullName, department });
      await refreshProfile();
      toast({ title: 'Administrator profile updated', variant: 'success' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Platform & Administrator Settings"
      breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Settings' }]}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Administrator Profile</CardTitle>
            <CardDescription>Manage your institutional identity details.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Email (Read-Only)</Label>
                <Input value={user?.email ?? ''} disabled />
              </div>
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving...' : 'Update Profile'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Firebase Serverless Environment</CardTitle>
            <CardDescription>
              Runtime status of Authentication, Cloud Firestore, Cloud Functions &amp; App Check.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded border border-slate-200 p-3">
              <div className="flex items-center gap-2.5">
                <Server className="h-4 w-4 text-[#2563EB]" />
                <span className="font-medium text-[#0F2942]">Backend Execution Mode</span>
              </div>
              <Badge variant={backendMode === 'demo' ? 'warning' : 'success'}>
                {backendMode === 'demo'
                  ? 'Demo Sandbox'
                  : backendMode === 'emulator'
                  ? 'Firebase Emulator'
                  : 'Production Firebase'}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded border border-slate-200 p-3">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 text-[#2563EB]" />
                <span className="font-medium text-[#0F2942]">Privileged Admin Provisioning</span>
              </div>
              <span className="text-xs font-mono text-slate-600">functions/seedAdmin.ts</span>
            </div>
            <div className="flex items-center justify-between rounded border border-slate-200 p-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span className="font-medium text-[#0F2942]">Firestore Security Rules</span>
              </div>
              <Badge variant="primary">Enforced</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
};
