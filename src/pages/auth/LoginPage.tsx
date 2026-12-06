import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock, ShieldCheck, GraduationCap, AlertCircle } from 'lucide-react';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { GoogleIcon } from '@/components/common/GoogleIcon';
import { useAuth } from '@/contexts/AuthContext';
import { loginSchema, LoginInput } from '@/schemas';
import { UserRole } from '@/types';

export const LoginPage: React.FC = () => {
  const [portalRole, setPortalRole] = useState<UserRole>('student');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { login, loginWithGoogle, backendMode } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberSession: true },
  });

  const onSubmit = async (data: LoginInput) => {
    setAuthError(null);
    try {
      const profile = await login({
        email: data.email,
        password: data.password,
        rememberSession,
        expectedRole: portalRole,
      });
      if (profile.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/student/dashboard', { replace: true });
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    try {
      const profile = await loginWithGoogle({
        rememberSession,
        expectedRole: portalRole,
      });
      if (profile.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/student/dashboard', { replace: true });
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const fillDemoCredentials = (role: UserRole) => {
    setPortalRole(role);
    setAuthError(null);
    if (role === 'admin') {
      setValue('email', 'admin@proctora.edu');
      setValue('password', 'Admin@123');
    } else {
      setValue('email', 'student@proctora.edu');
      setValue('password', 'Student@123');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-4">
          <Card>
            <CardHeader className="space-y-1 text-center">
              <CardTitle className="text-2xl font-bold text-[#0F2942]">
                Sign In to PROCTORA
              </CardTitle>
              <CardDescription>
                Select your institutional portal to access examinations or administration
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <Tabs
                value={portalRole}
                onValueChange={(val) => {
                  setPortalRole(val as UserRole);
                  setAuthError(null);
                }}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="student" className="gap-1.5">
                    <GraduationCap className="h-4 w-4" />
                    Student Login
                  </TabsTrigger>
                  <TabsTrigger value="admin" className="gap-1.5">
                    <ShieldCheck className="h-4 w-4" />
                    Administrator
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="student" className="mt-4">
                  <p className="text-xs text-slate-500">
                    Access your scheduled examinations, live assessments, and published results.
                  </p>
                </TabsContent>
                <TabsContent value="admin" className="mt-4">
                  <div className="rounded-md border border-blue-200 bg-blue-50/60 p-3 text-xs text-slate-700">
                    Administrator accounts are provisioned via privileged backend setup and verified
                    using Firebase Auth custom claims.
                  </div>
                </TabsContent>
              </Tabs>

              {authError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="login-email">Email Address</Label>
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder={
                      portalRole === 'admin' ? 'admin@institution.edu' : 'student@institution.edu'
                    }
                    {...register('email')}
                  />
                  {errors.email && (
                    <p className="text-xs text-red-600">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="login-password">Password</Label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-[#2563EB] hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className="pr-10"
                      {...register('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-red-600">{errors.password.message}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="remember-session"
                    checked={rememberSession}
                    onCheckedChange={(v) => setRememberSession(Boolean(v))}
                  />
                  <Label htmlFor="remember-session" className="text-xs text-slate-600 font-normal">
                    Remember authenticated session on this device
                  </Label>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  disabled={isSubmitting || googleLoading}
                >
                  <Lock className="h-4 w-4" />
                  {isSubmitting
                    ? 'Verifying Credentials...'
                    : portalRole === 'admin'
                    ? 'Sign In to Admin Console'
                    : 'Sign In to Student Portal'}
                </Button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200" />
                <span className="mx-3 shrink text-xs text-slate-400">or</span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full bg-white"
                onClick={handleGoogleSignIn}
                disabled={isSubmitting || googleLoading}
              >
                <GoogleIcon />
                {googleLoading
                  ? 'Connecting to Google...'
                  : portalRole === 'admin'
                  ? 'Continue with Google (Verified Admin)'
                  : 'Continue with Google'}
              </Button>

              {portalRole === 'student' && (
                <p className="text-center text-xs text-slate-600 pt-1">
                  New student?{' '}
                  <Link to="/register" className="font-semibold text-[#2563EB] hover:underline">
                    Create a student account
                  </Link>
                </p>
              )}
            </CardContent>
          </Card>

          {backendMode === 'demo' && (
            <Card className="border-amber-200 bg-amber-50/70">
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-amber-900">
                    Demo Sandbox Credentials (Sample Data)
                  </p>
                  <Badge variant="warning">Local Simulation</Badge>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="bg-white text-xs"
                    onClick={() => fillDemoCredentials('student')}
                  >
                    Fill Demo Student
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="bg-white text-xs"
                    onClick={() => fillDemoCredentials('admin')}
                  >
                    Fill Demo Admin
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};
