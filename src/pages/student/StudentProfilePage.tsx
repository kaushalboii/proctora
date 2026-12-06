import React, { useState } from 'react';
import { CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import { authService } from '@/services/auth/authService';
import { DEPARTMENTS } from '@/types';

export const StudentProfilePage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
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
      toast({ title: 'Profile updated', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update profile.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyEmail = async () => {
    await authService.resendVerificationEmail();
    await refreshProfile();
    toast({
      title: 'Verification email processed',
      description: 'Check your institutional inbox to confirm your email.',
      variant: 'success',
    });
  };

  return (
    <AppShell
      title="My Profile"
      breadcrumbs={[{ label: 'Student', to: '/student/dashboard' }, { label: 'Profile' }]}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Personal Academic Details</CardTitle>
            <CardDescription>
              Student ID and role claims are locked by institutional administrators.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Student ID</Label>
                <Input value={user?.studentId ?? ''} disabled />
              </div>
              <div className="space-y-1.5">
                <Label>Email Address</Label>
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
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account Verification &amp; Security</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center justify-between rounded border border-slate-200 p-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                <span>Account Status</span>
              </div>
              <Badge variant="success" className="capitalize">
                {user?.accountStatus}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded border border-slate-200 p-3">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#2563EB]" />
                <span>Email Verification</span>
              </div>
              {user?.emailVerified ? (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Verified
                </Badge>
              ) : (
                <Button size="sm" variant="outline" onClick={handleVerifyEmail}>
                  Verify Email
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
};
