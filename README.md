<div align="center">

# PROCTORA

### **Secure Assessments. Smarter Outcomes.**

A secure, scalable, serverless cloud-based online examination platform powered by **React, TypeScript, Tailwind CSS, Firebase Authentication, Cloud Firestore, and Cloud Functions**, deployed on **GitHub Pages**.

[![Live Platform](https://img.shields.io/badge/Live%20Platform-GitHub%20Pages-2563EB?style=for-the-badge&logo=github)](https://kaushalboii.github.io/proctora/)
[![Release](https://img.shields.io/github/v/release/kaushalboii/proctora?style=for-the-badge&color=0F2942)](https://github.com/kaushalboii/proctora/releases)
[![Deploy CI/CD](https://img.shields.io/github/actions/workflow/status/kaushalboii/proctora/deploy-gh-pages.yml?style=for-the-badge&label=GitHub%20Pages%20CI)](https://github.com/kaushalboii/proctora/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge)](./LICENSE)

</div>

---

## Live Preview & Screenshots

> **Live Application:** [https://kaushalboii.github.io/proctora/](https://kaushalboii.github.io/proctora/)

### Public Landing Page
![PROCTORA Landing Page](docs/images/landing-page.png)

### Authentication Portal (Email/Password + Google Sign-In)
![PROCTORA Login Portal](docs/images/login-page.png)

### Administrator Dashboard & Analytics
![PROCTORA Administrator Dashboard](docs/images/admin-dashboard.png)

### 5-Step Examination Creation Wizard
![PROCTORA Exam Creation Wizard](docs/images/exam-wizard.png)

### Distraction-Free Student Examination Workspace
![PROCTORA Student Exam Interface](docs/images/student-exam-interface.png)

### Module 3: Cloud Database & Audit Log Explorer
![PROCTORA Cloud Database Management](docs/images/database-explorer.png)

---

## Core Academic Modules

### Module 1 — User Authentication
- **Student Registration (`/register`):** Full name, institutional email, student ID, department selection, password strength validation, and email verification.
- **Dedicated Portals (`/login`):** Separate **Student Login** and **Administrator** portals. Public administrator registration is disabled; administrators are provisioned via privileged CLI ([seedAdmin.ts](functions/src/scripts/seedAdmin.ts)) and verified using backend **Firebase Auth custom claims** (`role: 'admin'`).
- **Google Sign-In:** One-click `Continue with Google` for student onboarding and verified administrator sign-in.
- **Route Protection:** Authentication guards, role-based redirects, `/forgot-password`, `/unauthorized` (403), and `404` error handling.

### Module 2 — Exam Management
- **5-Step Exam Creation Wizard:** Basic info, schedule & grading rules (duration, passing marks, negative marking, randomization, result publication), MCQ editor + CSV import + Question Bank picker, cohort/department assignment, and preview/publish.
- **Balanced Departmental Question Bank:** Categorized by subject, topic, and difficulty with bulk CSV import and one-click starter seeding (**5 equal MCQs and answer keys per department across all 6 departments = 30 questions**).
- **Single-Attempt Exam Engine:** Server-synced countdown timer, continuous autosave with refresh recovery, question status palette (*Answered*, *Unanswered*, *Marked for Review*, *Not Visited*), single-attempt lock (`maxAttempts: 1`), and idempotent manual/expiry submission.
- **One-Click Results & Analytics:** Administrators can evaluate all pending submissions against isolated answer keys (`privateQuestions`) and publish all student results in one click, plus export CSV reports and analyze subject/department performance with Recharts.

### Module 3 — Cloud Database Management
- **Cloud Firestore Collections:** `users`, `exams`, `exams/{examId}/privateQuestions`, `exams/{examId}/studentQuestions`, `questionBanks`, `examAttempts`, `submissions`, `results`, `auditLogs`, and `monitoringEvents`.
- **Answer-Key Isolation:** `privateQuestions` and `questionBanks` are locked to administrator claims via [firestore.rules](firestore.rules); students receive sanitized `studentQuestions` with zero correct answers or explanations.
- **Live Notifications & Audit Trail:** Real-time bell notifications for newly published exams/results (Students) and registrations/submissions (Admins), backed by immutable audit logs.

---

## Architecture Overview

```mermaid
flowchart LR
  U[Student / Admin Browser] --> GH[GitHub Pages Static SPA]
  GH --> FA[Firebase Authentication + Google Sign-In]
  GH --> FS[Cloud Firestore + Security Rules]
  GH -. Optional Blaze .-> CF[Cloud Functions v2]
  CF --> FS
  CLI[Admin CLI seedAdmin / seedData] --> FA
  CLI --> FS
```

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, TypeScript, Tailwind CSS v4, Radix UI, Lucide React, React Router v7, React Hook Form, Zod, Recharts |
| **Serverless Backend** | Firebase Authentication, Cloud Firestore, Firestore Security Rules & Composite Indexes, Cloud Functions v2 (Blaze optional), Firebase App Check |
| **Testing** | Vitest, React Testing Library, Playwright, Firebase Emulator Suite |
| **Hosting & CI/CD** | GitHub Pages (`gh-pages` + GitHub Actions), Firebase Hosting support |

---

## Project Structure

```text
proctora/
├── .github/workflows/
│   ├── deploy-gh-pages.yml     # Automated GitHub Pages build & deploy
│   └── release.yml             # Automated GitHub Release on v* tags
├── docs/images/                # Application screenshots for documentation
├── e2e/                        # Playwright end-to-end tests
├── functions/                  # Firebase Cloud Functions v2 & Admin CLI seeders
│   └── src/
│       ├── auth/               # initializeUserProfile, assignUserRole, updateAccountStatus
│       ├── exams/              # createExam, updateExam, publishExam, startExam, getExamQuestions
│       ├── submissions/        # saveExamAnswers, submitExam, autoSubmitExpiredExam, scheduler
│       ├── results/            # evaluateExam, publishResults
│       ├── database/           # generateAuditLog, updateExamStatistics, cleanupExpiredTemporaryData
│       └── scripts/            # seedAdmin.ts, seedExamData.ts
├── scripts/                    # GitHub Pages & Firebase Hosting build scripts
├── src/
│   ├── components/             # Reusable UI primitives, common widgets, straight layouts
│   ├── contexts/               # AuthContext
│   ├── pages/                  # Public, Auth, Student, and Admin pages
│   ├── routes/                 # Role-based ProtectedRoute guards
│   ├── schemas/                # Zod validation schemas
│   ├── services/               # Firebase, Demo Sandbox, Exams, Questions, Students, Results, Notifications
│   └── test/                   # Vitest unit & integration test suites
├── firestore.rules             # Strict RBAC & answer-key isolation rules
├── firestore.indexes.json      # Composite Firestore indexes
├── storage.rules               # Firebase Storage validation rules
├── firebase.json               # Firebase project & emulator configuration
├── CHANGELOG.md                # Release history
└── LICENSE                     # MIT License
```

---

## Local Development & Firebase Setup

### 1. Install Dependencies
```bash
npm install
npm --prefix functions install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
> **Note:** Never commit `.env` or any Firebase service account JSON (`*firebase-adminsdk*.json`, `*serviceAccount*.json`). All secret patterns are blocked in `.gitignore`.

### 3. Run Locally
```bash
npm run dev
```

### 4. Deploy Backend on Free Firebase Spark Plan (\$0/month)
PROCTORA runs **100% free** on Firebase Spark using **Authentication + Cloud Firestore**:
1. Enable **Email/Password** and **Google** in **Firebase Console → Authentication → Sign-in method**.
2. Add your deployment domain (`kaushalboii.github.io`) under **Authentication → Settings → Authorized domains**.
3. Deploy Firestore Security Rules & Indexes:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules,firestore:indexes
   ```
4. Bootstrap your Administrator account (download your Service Account JSON outside the repo):
   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\serviceAccountKey.json"
   npm --prefix functions run seed:admin -- --email admin@institution.edu --password 'StrongPassword123!' --name "PROCTORA Admin"
   npm --prefix functions run seed:data
   ```

*(Optional)* If upgrading to **Firebase Blaze** for Cloud Functions v2:
```bash
npm --prefix functions run build
firebase deploy --only functions
# Set VITE_USE_CLOUD_FUNCTIONS=true in .env / GitHub Secrets
```

---

## Testing

```bash
# TypeScript strict check
npm run lint

# Vitest unit & integration suite
npm test

# Cloud Functions TypeScript build
npm --prefix functions run build

# Playwright E2E tests (desktop + mobile)
npx playwright install chromium
npm run test:e2e
```

---

## Releases

See [CHANGELOG.md](./CHANGELOG.md) and the [GitHub Releases](https://github.com/kaushalboii/proctora/releases) page for versioned builds and release notes.

To cut a new release:
```bash
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0
```

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
