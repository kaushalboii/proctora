# Changelog

All notable changes to **PROCTORA** are documented in this file.

## [v1.0.0] - 2026-12-07

### Added
- **Brand & Straight-and-Level UI System:** Geometric PROCTORA logo, deep navy & royal blue SaaS palette, Inter typography, responsive AppShell (sidebar, header, breadcrumbs, live notifications), and reusable UI primitives (`src/components/ui/`).
- **Public Website:** Landing page (`/`) with straight dashboard preview, `/features`, and `/about` pages.
- **Module 1 — User Authentication:**
  - Student Registration (`/register`), Student & Administrator Login (`/login`), Password Reset (`/forgot-password`), Email Verification, and Google Sign-In (`Continue with Google`).
  - Role-based route guards (`ProtectedRoute`), `/unauthorized` (403), and `*` (404) handling.
  - Privileged Administrator CLI bootstrapper (`functions/src/scripts/seedAdmin.ts`) using Firebase Auth custom claims (`role: 'admin'`).
- **Module 2 — Exam Management & Student Workspace:**
  - Administrator Dashboard with KPI cards and Recharts analytics.
  - 5-step Examination Creation Wizard with Question Bank picker, CSV import, question reordering, marks sync, and cohort/department assignment.
  - Categorized Question Bank with bulk CSV import and balanced starter content (**5 questions + answer keys per department across all 6 departments = 30 questions**).
  - Distraction-free Student Examination Interface with server-synced countdown timer, continuous autosave, refresh recovery, review flags, single-attempt enforcement (`maxAttempts: 1`), and idempotent submission.
  - One-click **Get & Publish All Results** evaluating pending submissions against isolated answer keys (`privateQuestions`) and exporting CSV reports.
- **Module 3 — Cloud Database Management & Serverless Backend:**
  - Cloud Firestore schema (`users`, `exams`, `privateQuestions`, `studentQuestions`, `questionBanks`, `examAttempts`, `submissions`, `results`, `auditLogs`, `monitoringEvents`).
  - Strict `firestore.rules`, `firestore.indexes.json`, `storage.rules`, and full Cloud Functions v2 backend (`functions/src/`).
  - 100% Free Firebase Spark Plan compatibility alongside optional Blaze Cloud Functions & Emulator Suite support.
  - Live clickable notification feed for Students and Administrators.
- **Deployment & Testing:**
  - Automated GitHub Pages CI/CD workflow (`.github/workflows/deploy-gh-pages.yml`) with SHA-256 Git repository support and SPA `404.html` fallback.
  - Vitest + React Testing Library unit/integration suite (`13/13` tests) and Playwright E2E suite (`8/8` desktop + mobile checks).
