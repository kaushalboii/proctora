import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Clock,
  Database,
  Lock,
  CheckCircle2,
  Server,
  BarChart3,
  FileCheck2,
  Users,
  ChevronDown,
  ArrowRight,
  Layers,
  KeyRound,
  CloudCog,
  Building2,
} from 'lucide-react';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';

const FAQS = [
  {
    q: 'How does PROCTORA prevent students from tampering with exam timers or scores?',
    a: 'All examination deadlines are calculated and enforced by Firebase Cloud Functions using server timestamps. Answer keys remain isolated in administrator-only Firestore collections and are never transmitted to the browser during an active attempt.',
  },
  {
    q: 'Can students register as administrators from the public registration page?',
    a: 'No. Public registration creates student accounts only and assigns the student custom claim on the backend. Administrator accounts must be provisioned through a privileged server-side setup process.',
  },
  {
    q: 'What happens if a student loses internet connectivity or refreshes the browser during an exam?',
    a: 'PROCTORA automatically saves responses continuously and restores the student’s exact progress, flagged questions, and server-calculated remaining time upon reconnection or refresh.',
  },
  {
    q: 'Does PROCTORA require a traditional always-running backend server?',
    a: 'No. PROCTORA runs entirely on serverless Firebase infrastructure—Authentication, Cloud Firestore, Cloud Functions, Storage, App Check, and static CDN hosting.',
  },
];

export const LandingPage: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactSent, setContactSent] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', institution: '', message: '' });
  const { toast } = useToast();

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      toast({
        title: 'Missing fields',
        description: 'Please enter your name, email, and inquiry message.',
        variant: 'error',
      });
      return;
    }
    setContactSent(true);
    toast({
      title: 'Inquiry recorded',
      description: 'Thank you for contacting PROCTORA. Our institutional onboarding team will respond shortly.',
      variant: 'success',
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero Section — Strictly straight and level */}
        <section className="border-b border-slate-200 bg-white py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-6">
                <Badge variant="primary" className="px-3 py-1 text-xs font-semibold">
                  Serverless Cloud Examination Platform
                </Badge>
                <h1 className="text-4xl font-extrabold tracking-tight text-[#0F2942] sm:text-5xl leading-tight">
                  Secure Assessments. Smarter Outcomes.
                </h1>
                <p className="text-lg leading-relaxed text-slate-600">
                  Experience a modern online examination platform designed to simplify assessments,
                  strengthen examination security, and deliver scalable performance through
                  serverless cloud technology.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <Button asChild size="lg" variant="primary">
                    <Link to="/register">
                      Get Started
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link to="/features">Explore Platform</Link>
                  </Button>
                </div>
                <div className="grid grid-cols-3 gap-4 border-t border-slate-200 pt-6">
                  <div>
                    <p className="text-2xl font-bold text-[#0F2942]">100%</p>
                    <p className="text-xs text-slate-500">Server-Side Grading</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#0F2942]">Zero</p>
                    <p className="text-xs text-slate-500">Exposed Answer Keys</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#0F2942]">Auto</p>
                    <p className="text-xs text-slate-500">Elastic Cloud Scaling</p>
                  </div>
                </div>
              </div>

              {/* Straight Rectangular SaaS Dashboard Preview */}
              <div className="lg:col-span-6">
                <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 rounded-t-md">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                      <span className="ml-2 text-xs font-semibold text-[#0F2942]">
                        PROCTORA Console Preview
                      </span>
                    </div>
                    <Badge variant="success">Live Serverless Sync</Badge>
                  </div>

                  <div className="grid grid-cols-12 gap-3 pt-3">
                    <div className="col-span-4 rounded-md border border-slate-200 bg-[#0F2942] p-3 text-white space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-300">
                        Navigation
                      </p>
                      <div className="rounded bg-[#2563EB] px-2.5 py-1.5 text-xs font-medium">
                        Admin Overview
                      </div>
                      <div className="rounded px-2.5 py-1.5 text-xs text-slate-300">
                        Examinations
                      </div>
                      <div className="rounded px-2.5 py-1.5 text-xs text-slate-300">
                        Question Bank
                      </div>
                      <div className="rounded px-2.5 py-1.5 text-xs text-slate-300">
                        Results &amp; Audit
                      </div>
                    </div>

                    <div className="col-span-8 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-md border border-slate-200 bg-white p-3">
                          <p className="text-[11px] text-slate-500">Active Exams</p>
                          <p className="mt-1 text-xl font-bold text-[#0F2942]">14</p>
                        </div>
                        <div className="rounded-md border border-slate-200 bg-white p-3">
                          <p className="text-[11px] text-slate-500">Pass Rate</p>
                          <p className="mt-1 text-xl font-bold text-emerald-600">88.4%</p>
                        </div>
                      </div>
                      <div className="rounded-md border border-slate-200 bg-white p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold text-[#0F2942]">
                            Server-Verified Submissions
                          </p>
                          <span className="text-[11px] text-[#2563EB] font-medium">
                            Firestore Atomic
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs bg-slate-50 px-2.5 py-1.5 rounded border border-slate-100">
                            <span className="text-slate-700 font-medium">Cloud Architecture</span>
                            <Badge variant="success">Evaluated</Badge>
                          </div>
                          <div className="flex items-center justify-between text-xs bg-slate-50 px-2.5 py-1.5 rounded border border-slate-100">
                            <span className="text-slate-700 font-medium">Database Systems</span>
                            <Badge variant="primary">Published</Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 1. Platform Highlights */}
        <section className="py-14 border-b border-slate-200 bg-[#F8FAFC]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Zero-Trust Scoring',
                  desc: 'Answer keys never reach the client; evaluations run atomically in Cloud Functions.',
                },
                {
                  icon: Clock,
                  title: 'Authoritative Timers',
                  desc: 'Deadlines are calculated on the server and enforced even across browser refreshes.',
                },
                {
                  icon: Server,
                  title: 'Serverless Elasticity',
                  desc: 'Handles concurrent campus cohorts without provisioning or maintaining servers.',
                },
                {
                  icon: BarChart3,
                  title: 'Actionable Analytics',
                  desc: 'Subject performance, pass/fail ratios, and exportable institutional reports.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.title} className="h-full">
                    <CardContent className="p-6">
                      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-blue-50 text-[#2563EB]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-[#0F2942]">{item.title}</h3>
                      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. Three Primary Academic Modules */}
        <section className="py-16 bg-white border-b border-slate-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <Badge variant="accent">Core Academic Architecture</Badge>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#0F2942]">
                Three Integrated Serverless Modules
              </h2>
              <p className="mt-2 text-base text-slate-600">
                PROCTORA unifies identity verification, assessment lifecycle management, and cloud
                database integrity into one cohesive system.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="primary">Module 1</Badge>
                    <KeyRound className="h-5 w-5 text-[#2563EB]" />
                  </div>
                  <CardTitle className="pt-2 text-lg">User Authentication</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-slate-600">
                  <p>
                    Firebase Authentication with student registration, email verification, password
                    reset, and backend custom claims for role-based access control.
                  </p>
                  <ul className="space-y-1.5 pt-2 text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      Dedicated Student &amp; Admin Portals
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      Protected Routes &amp; Account Lifecycle
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="primary">Module 2</Badge>
                    <FileCheck2 className="h-5 w-5 text-[#2563EB]" />
                  </div>
                  <CardTitle className="pt-2 text-lg">Exam Management</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-slate-600">
                  <p>
                    End-to-end 5-step exam wizard, CSV-enabled question bank, cohort assignment,
                    autosaving examination engine, and instant server evaluation.
                  </p>
                  <ul className="space-y-1.5 pt-2 text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      Distraction-Free Examination Workspace
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      Idempotent &amp; Auto-Expired Submissions
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="primary">Module 3</Badge>
                    <Database className="h-5 w-5 text-[#2563EB]" />
                  </div>
                  <CardTitle className="pt-2 text-lg">Cloud Database Management</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-slate-600">
                  <p>
                    Cloud Firestore structured collections with composite indexes, atomic
                    transactions, strict Security Rules, and tamper-resistant audit trails.
                  </p>
                  <ul className="space-y-1.5 pt-2 text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      Student Data &amp; Answer-Key Isolation
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      Real-Time Collection &amp; Audit Explorer
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* 3. Main Features */}
        <section className="py-16 bg-[#F8FAFC] border-b border-slate-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="text-3xl font-bold text-[#0F2942]">
                Everything Institutions Need for Online Assessments
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Built with structured workflows for both academic administrators and students.
              </p>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                '5-Step Examination Creation Wizard',
                'Categorized Question Bank with CSV Import',
                'Department & Cohort Student Assignment',
                'Continuous Autosave & Refresh Recovery',
                'Question Review Flags & Status Palette',
                'Automated Grading & Result Publishing',
                'Department & Subject Performance Charts',
                'Student Account Activation Controls',
                'Audit Logs & Visibility Telemetry',
              ].map((feat) => (
                <div
                  key={feat}
                  className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-5 py-4"
                >
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2563EB]" />
                  <span className="text-sm font-medium text-[#0F2942]">{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. How PROCTORA Works */}
        <section id="how-it-works" className="py-16 bg-white border-b border-slate-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold text-[#0F2942]">How PROCTORA Works</h2>
              <p className="mt-2 text-base text-slate-600">
                A deterministic, auditable four-stage workflow from exam creation to result
                publication.
              </p>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-4">
              {[
                {
                  step: '01',
                  title: 'Author & Schedule',
                  desc: 'Administrators build question banks, configure negative marking and schedules, and assign cohorts.',
                },
                {
                  step: '02',
                  title: 'Verify & Launch',
                  desc: 'Authenticated students launch assigned exams; Cloud Functions lock a server-side deadline.',
                },
                {
                  step: '03',
                  title: 'Attempt & Autosave',
                  desc: 'Students navigate questions seamlessly while responses autosave continuously to Firestore.',
                },
                {
                  step: '04',
                  title: 'Evaluate & Publish',
                  desc: 'Server-side grading computes scores against isolated answer keys and publishes analytics.',
                },
              ].map((item) => (
                <Card key={item.step}>
                  <CardContent className="p-6">
                    <span className="inline-block rounded bg-[#0F2942] px-2.5 py-1 text-xs font-bold text-white">
                      STEP {item.step}
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-[#0F2942]">{item.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Security & Cloud Infrastructure + Institutional Benefits */}
        <section className="py-16 bg-[#F8FAFC] border-b border-slate-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <Lock className="h-5 w-5 text-[#2563EB]" />
                  <CardTitle>Security &amp; Reliability Controls</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-slate-600">
                <p>
                  Every privileged Cloud Function validates Firebase Auth tokens, custom claims,
                  and Zod schemas before touching Firestore.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="rounded border border-slate-200 bg-slate-50 p-3">
                    <p className="font-semibold text-[#0F2942]">Firebase App Check</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Protects backend endpoints against unauthorized automated traffic.
                    </p>
                  </div>
                  <div className="rounded border border-slate-200 bg-slate-50 p-3">
                    <p className="font-semibold text-[#0F2942]">Idempotent Submissions</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Firestore transactions prevent duplicate submissions and double scoring.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <CloudCog className="h-5 w-5 text-[#2563EB]" />
                  <CardTitle>Cloud Infrastructure &amp; Institutional Benefits</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-slate-600">
                <p>
                  Designed for universities, engineering colleges, and training institutes seeking
                  zero infrastructure maintenance and transparent academic reporting.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="rounded border border-slate-200 bg-slate-50 p-3 flex items-start gap-2.5">
                    <Building2 className="h-4 w-4 text-[#0F2942] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#0F2942]">Department Isolation</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Target exams across specific departments or student cohorts.
                      </p>
                    </div>
                  </div>
                  <div className="rounded border border-slate-200 bg-slate-50 p-3 flex items-start gap-2.5">
                    <Layers className="h-4 w-4 text-[#0F2942] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#0F2942]">Zero Server Ops</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Scheduled Cloud Functions handle expired attempts automatically.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* 6. FAQ */}
        <section className="py-16 bg-white border-b border-slate-200">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-[#0F2942]">Frequently Asked Questions</h2>
              <p className="mt-2 text-sm text-slate-600">
                Technical and operational answers about PROCTORA’s serverless examination model.
              </p>
            </div>
            <div className="mt-8 space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="rounded-lg border border-slate-200 bg-white">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between px-5 py-4 text-left"
                    >
                      <span className="text-sm font-semibold text-[#0F2942]">{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-500 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 px-5 py-3 text-sm text-slate-600 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. Contact Section */}
        <section id="contact" className="py-16 bg-[#F8FAFC]">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
              <div className="md:col-span-5 space-y-4">
                <Badge variant="navy">Institutional Support</Badge>
                <h2 className="text-2xl font-bold text-[#0F2942]">
                  Ready to Modernize Your Examinations?
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Reach out for institutional onboarding, Firebase deployment guidance, or academic
                  pilot evaluations.
                </p>
                <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2 font-semibold text-[#0F2942]">
                    <Users className="h-4 w-4 text-[#2563EB]" />
                    Quick Demo Access
                  </div>
                  <p>
                    Explore the live application immediately via the <Link to="/login" className="text-[#2563EB] font-medium hover:underline">Login portal</Link> or create a student account on{' '}
                    <Link to="/register" className="text-[#2563EB] font-medium hover:underline">Register</Link>.
                  </p>
                </div>
              </div>

              <Card className="md:col-span-7">
                <CardHeader>
                  <CardTitle>Contact PROCTORA Team</CardTitle>
                </CardHeader>
                <CardContent>
                  {contactSent ? (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                      Your inquiry has been submitted. We will follow up via email shortly.
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="contact-name">Full Name</Label>
                          <Input
                            id="contact-name"
                            value={contactForm.name}
                            onChange={(e) =>
                              setContactForm((p) => ({ ...p, name: e.target.value }))
                            }
                            placeholder="Dr. Rajesh Kumar"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="contact-email">Institutional Email</Label>
                          <Input
                            id="contact-email"
                            type="email"
                            value={contactForm.email}
                            onChange={(e) =>
                              setContactForm((p) => ({ ...p, email: e.target.value }))
                            }
                            placeholder="dean@university.edu"
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="contact-inst">Institution Name</Label>
                        <Input
                          id="contact-inst"
                          value={contactForm.institution}
                          onChange={(e) =>
                            setContactForm((p) => ({ ...p, institution: e.target.value }))
                          }
                          placeholder="National Institute of Technology"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="contact-msg">Message</Label>
                        <Textarea
                          id="contact-msg"
                          value={contactForm.message}
                          onChange={(e) =>
                            setContactForm((p) => ({ ...p, message: e.target.value }))
                          }
                          placeholder="Tell us about your cohort size and examination workflow..."
                        />
                      </div>
                      <Button type="submit" variant="primary">
                        Send Inquiry
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
