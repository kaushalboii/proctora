import React from 'react';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const AboutPage: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicNavbar />
      <main className="flex-1 py-14">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="space-y-3">
            <Badge variant="navy">About PROCTORA</Badge>
            <h1 className="text-4xl font-bold text-[#0F2942]">
              Serverless Cloud Architecture for Academic Integrity
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              PROCTORA is designed to solve the reliability, security, and scalability bottlenecks
              of traditional examination servers by moving authentication, database isolation,
              deadline enforcement, and automated evaluation onto managed serverless primitives.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <Badge variant="primary" className="w-fit">Module 1</Badge>
                <CardTitle className="pt-2">User Authentication</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600 leading-relaxed">
                Implements Firebase Authentication with strict input validation, email verification,
                role-based route protection, and custom JWT claims verified on every backend call.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <Badge variant="primary" className="w-fit">Module 2</Badge>
                <CardTitle className="pt-2">Exam Management</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600 leading-relaxed">
                Provides a complete lifecycle from question bank authoring and 5-step exam creation
                to timed student attempts, autosave recovery, and instant analytics.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <Badge variant="primary" className="w-fit">Module 3</Badge>
                <CardTitle className="pt-2">Cloud Database Management</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600 leading-relaxed">
                Uses Cloud Firestore collections, composite indexes, transactional submissions,
                answer-key isolation, and immutable audit logging.
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Security Design Principles</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-slate-600">
              <div className="rounded border border-slate-200 p-4">
                <p className="font-semibold text-[#0F2942]">Server-Authoritative Deadlines</p>
                <p className="mt-1">
                  Browser clocks are never trusted for submission eligibility. Cloud Functions compute
                  and verify deadlines using server time.
                </p>
              </div>
              <div className="rounded border border-slate-200 p-4">
                <p className="font-semibold text-[#0F2942]">Protected Answer Keys</p>
                <p className="mt-1">
                  Correct answers and explanations live exclusively in administrator-only subcollections
                  and are stripped before questions reach the student UI.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};
