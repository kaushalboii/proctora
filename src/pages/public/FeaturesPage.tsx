import React from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Clock,
  FileSpreadsheet,
  BarChart3,
  Database,
  Lock,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const FEATURE_GROUPS = [
  {
    icon: Shield,
    badge: 'Security',
    title: 'Backend-Verified Authentication & RBAC',
    points: [
      'Firebase Authentication with email verification and password reset',
      'Signed Firebase custom claims separating Student and Administrator roles',
      'No public administrator registration; privileged server-side setup only',
      'Account activation and suspension enforced in Firestore rules & Functions',
    ],
  },
  {
    icon: FileSpreadsheet,
    badge: 'Authoring',
    title: '5-Step Examination Creation & Question Bank',
    points: [
      'Structured multi-step wizard preserving state across all steps',
      'Reusable question bank categorized by subject, topic, and difficulty',
      'Bulk CSV import for rapid onboarding of multiple-choice questions',
      'Flexible cohort assignment: all students, department-wise, or selected',
    ],
  },
  {
    icon: Clock,
    badge: 'Exam Engine',
    title: 'Distraction-Free Student Examination Workspace',
    points: [
      'Server-authoritative countdown timer synchronized across page refreshes',
      'Continuous autosave with live Saving / Saved / Connection Issue status',
      'Question palette showing Answered, Unanswered, Marked-for-Review, Not-Visited',
      'Idempotent submission and scheduled auto-submission on deadline expiry',
    ],
  },
  {
    icon: BarChart3,
    badge: 'Analytics',
    title: 'Automated Grading & Institutional Analytics',
    points: [
      'Server-side scoring with configurable negative marking and pass thresholds',
      'Controlled result publication (immediate or administrator-approved)',
      'Subject-wise averages, pass/fail distribution, and CSV report exports',
      'Comprehensive audit trail and optional tab-visibility monitoring events',
    ],
  },
];

export const FeaturesPage: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicNavbar />
      <main className="flex-1 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl space-y-4">
            <Badge variant="primary">Platform Capabilities</Badge>
            <h1 className="text-4xl font-bold tracking-tight text-[#0F2942]">
              Built for Secure, Scalable Institutional Assessments
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              Every module in PROCTORA is engineered with clean separation of duties, server-side
              enforcement, and a straight, distraction-free user interface.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {FEATURE_GROUPS.map((group) => {
              const Icon = group.icon;
              return (
                <Card key={group.title}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">{group.badge}</Badge>
                      <Icon className="h-5 w-5 text-[#2563EB]" />
                    </div>
                    <CardTitle className="pt-2">{group.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2.5 text-sm text-slate-600">
                      {group.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="bg-[#0F2942] text-white border-[#0F2942]">
            <CardContent className="p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-blue-300 text-xs font-semibold uppercase tracking-wider">
                  <Database className="h-4 w-4" />
                  <Lock className="h-4 w-4" />
                  Serverless Firebase Architecture
                </div>
                <h2 className="text-2xl font-bold">Experience PROCTORA Live</h2>
                <p className="text-sm text-slate-300 max-w-xl">
                  Sign in to the Student or Administrator workspace to test exam creation, question
                  banks, timed attempts, and server-side grading.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button asChild variant="primary" size="lg">
                  <Link to="/register">
                    Register as Student
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="bg-white text-[#0F2942] border-white hover:bg-slate-100"
                >
                  <Link to="/login">Portal Login</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};
