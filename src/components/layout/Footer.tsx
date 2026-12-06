import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/common/Logo';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 bg-[#0F2942] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <Logo size="md" variant="light" />
            <p className="text-sm leading-relaxed text-slate-300">
              Secure Assessments. Smarter Outcomes. Enterprise-grade serverless examination
              infrastructure built for educational institutions.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/features" className="hover:text-white transition-colors">
                  Features Overview
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-white transition-colors">
                  How PROCTORA Works
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  Academic Architecture
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Portal Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Academic Modules
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>Module 1: User Authentication</li>
              <li>Module 2: Exam Management</li>
              <li>Module 3: Cloud Database Management</li>
              <li>Serverless Cloud Functions</li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Security & Compliance
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>Server-Authoritative Deadlines</li>
              <li>Isolated Answer-Key Storage</li>
              <li>Firebase Custom Claims RBAC</li>
              <li>Immutable Audit Logging</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-700/70 pt-6 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} PROCTORA Examination Systems. All rights reserved.</p>
          <p>Powered by Firebase Authentication, Cloud Firestore & Serverless Functions</p>
        </div>
      </div>
    </footer>
  );
};
