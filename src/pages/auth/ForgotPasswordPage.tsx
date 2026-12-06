import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Mail, AlertCircle } from 'lucide-react';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { authService } from '@/services/auth/authService';
import { forgotPasswordSchema, ForgotPasswordInput } from '@/schemas';

export const ForgotPasswordPage: React.FC = () => {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordInput) => {
    setErrorMsg(null);
    try {
      await authService.sendPasswordReset(data.email);
      setSentTo(data.email);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send reset instructions.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl font-bold text-[#0F2942]">Reset Password</CardTitle>
              <CardDescription>
                Enter your registered institutional email address to receive a password reset link.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {sentTo ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                    <div>
                      <p className="font-semibold">Password Reset Dispatched</p>
                      <p className="mt-1">
                        If an account exists for <strong>{sentTo}</strong>, reset instructions have
                        been sent.
                      </p>
                    </div>
                  </div>
                  <Button asChild variant="outline" className="w-full">
                    <Link to="/login">
                      <ArrowLeft className="h-4 w-4" />
                      Back to Login
                    </Link>
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                  {errorMsg && (
                    <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label htmlFor="reset-email">Email Address</Label>
                    <Input
                      id="reset-email"
                      type="email"
                      placeholder="name@institution.edu"
                      {...register('email')}
                    />
                    {errors.email && (
                      <p className="text-xs text-red-600">{errors.email.message}</p>
                    )}
                  </div>
                  <Button type="submit" variant="primary" className="w-full" disabled={isSubmitting}>
                    <Mail className="h-4 w-4" />
                    {isSubmitting ? 'Sending Link...' : 'Send Reset Link'}
                  </Button>
                  <div className="text-center">
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F2942]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Return to Sign In
                    </Link>
                  </div>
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
