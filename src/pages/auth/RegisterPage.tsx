import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, CheckCircle2, AlertCircle, UserPlus } from 'lucide-react';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { GoogleIcon } from '@/components/common/GoogleIcon';
import { useAuth } from '@/contexts/AuthContext';
import { studentRegistrationSchema, StudentRegistrationInput } from '@/schemas';
import { DEPARTMENTS } from '@/types';

export const RegisterPage: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { registerStudent, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<StudentRegistrationInput>({
    resolver: zodResolver(studentRegistrationSchema),
    defaultValues: {
      fullName: '',
      email: '',
      studentId: '',
      department: '',
      password: '',
      confirmPassword: '',
    },
  });

  const passwordVal = watch('password') || '';
  const hasMinLen = passwordVal.length >= 8;
  const hasUpper = /[A-Z]/.test(passwordVal);
  const hasLower = /[a-z]/.test(passwordVal);
  const hasNumber = /[0-9]/.test(passwordVal);

  const onSubmit = async (data: StudentRegistrationInput) => {
    setErrorMsg(null);
    try {
      await registerStudent({
        fullName: data.fullName,
        email: data.email,
        studentId: data.studentId,
        department: data.department,
        password: data.password,
      });
      setRegisteredEmail(data.email);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  const handleGoogleRegister = async () => {
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      await loginWithGoogle({ expectedRole: 'student' });
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg">
          <Card>
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl font-bold text-[#0F2942]">
                Student Registration
              </CardTitle>
              <CardDescription>
                Create your PROCTORA student account. Administrator accounts cannot be created via
                public registration.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {registeredEmail ? (
                <div className="space-y-4 py-2">
                  <div className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                    <div>
                      <p className="font-semibold">Account Created Successfully</p>
                      <p className="mt-1 text-xs text-emerald-800">
                        Your student profile for <strong>{registeredEmail}</strong> is active and a
                        verification email has been triggered where configured.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="primary"
                    className="w-full"
                    onClick={() => navigate('/student/dashboard')}
                  >
                    Continue to Student Dashboard
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                  {errorMsg && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="reg-name">Full Name</Label>
                    <Input
                      id="reg-name"
                      placeholder="e.g., Aarav Sharma"
                      {...register('fullName')}
                    />
                    {errors.fullName && (
                      <p className="text-xs text-red-600">{errors.fullName.message}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-email">Institutional Email</Label>
                      <Input
                        id="reg-email"
                        type="email"
                        placeholder="student@university.edu"
                        {...register('email')}
                      />
                      {errors.email && (
                        <p className="text-xs text-red-600">{errors.email.message}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="reg-student-id">Student ID</Label>
                      <Input
                        id="reg-student-id"
                        placeholder="CS2026-041"
                        {...register('studentId')}
                      />
                      {errors.studentId && (
                        <p className="text-xs text-red-600">{errors.studentId.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="reg-dept">Department</Label>
                    <Select onValueChange={(v) => setValue('department', v, { shouldValidate: true })}>
                      <SelectTrigger id="reg-dept">
                        <SelectValue placeholder="Select your academic department" />
                      </SelectTrigger>
                      <SelectContent>
                        {DEPARTMENTS.map((dept) => (
                          <SelectItem key={dept} value={dept}>
                            {dept}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.department && (
                      <p className="text-xs text-red-600">{errors.department.message}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-password">Password</Label>
                      <div className="relative">
                        <Input
                          id="reg-password"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Min. 8 characters"
                          className="pr-10"
                          {...register('password')}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((p) => !p)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {errors.password && (
                        <p className="text-xs text-red-600">{errors.password.message}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="reg-confirm">Confirm Password</Label>
                      <Input
                        id="reg-confirm"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Re-enter password"
                        {...register('confirmPassword')}
                      />
                      {errors.confirmPassword && (
                        <p className="text-xs text-red-600">{errors.confirmPassword.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px]">
                    <span className={hasMinLen ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                      • 8+ characters
                    </span>
                    <span className={hasUpper ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                      • 1 uppercase letter
                    </span>
                    <span className={hasLower ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                      • 1 lowercase letter
                    </span>
                    <span className={hasNumber ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                      • 1 numeric digit
                    </span>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full"
                    disabled={isSubmitting || googleLoading}
                  >
                    <UserPlus className="h-4 w-4" />
                    {isSubmitting ? 'Creating Student Account...' : 'Create Student Account'}
                  </Button>

                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-slate-200" />
                    <span className="mx-3 shrink text-xs text-slate-400">or</span>
                    <div className="flex-grow border-t border-slate-200" />
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full bg-white"
                    onClick={handleGoogleRegister}
                    disabled={isSubmitting || googleLoading}
                  >
                    <GoogleIcon />
                    {googleLoading ? 'Connecting to Google...' : 'Continue with Google'}
                  </Button>

                  <p className="text-center text-xs text-slate-600">
                    Already registered?{' '}
                    <Link to="/login" className="font-semibold text-[#2563EB] hover:underline">
                      Sign in here
                    </Link>
                  </p>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};
