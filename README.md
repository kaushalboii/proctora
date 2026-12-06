# PROCTORA

**Secure Assessments. Smarter Outcomes.**

PROCTORA is a serverless cloud-based online examination platform built with React, TypeScript, Tailwind CSS, and Firebase (Authentication, Cloud Firestore, Cloud Functions, Storage, App Check, and Hosting), with dual deployment support for **GitHub Pages** (frontend) + **Firebase** (serverless backend).

---

## Core Academic Modules

1. **Module 1: User Authentication**
   - Student registration with institutional fields (Full Name, Email, Student ID, Department) and password strength validation
   - Dedicated Student Login and Administrator Login portals (no public administrator registration)
   - Firebase Authentication with email verification, password reset, session persistence, and backend custom claims (`role: 'admin' | 'student'`)
   - Protected routes with role-based access control and unauthorized (403) handling

2. **Module 2: Exam Management**
   - Administrator dashboard with KPI cards, Recharts activity/performance visualizations, and quick actions
   - 5-step Examination Creation Wizard (Basic Information, Settings, Questions + CSV Import + Question Bank picker, Student Assignment, Preview & Publish)
   - Categorized Question Bank (subject, topic, difficulty, CSV bulk import)
   - Distraction-free Student Examination Interface with server-authoritative countdown timer, autosave, refresh recovery, question review flags, idempotent submission, and scheduled auto-submission
   - Server-side automatic grading with negative marking support, result publication control, and CSV report export

3. **Module 3: Cloud Database Management**
   - Cloud Firestore schema across `users`, `exams`, `questionBanks`, `examAttempts`, `submissions`, `results`, `auditLogs`, and `monitoringEvents`
   - Answer-key isolation (`questionBanks` and `exams/{examId}/privateQuestions` restricted to administrators only)
   - Transactional submissions, composite Firestore indexes, audit logging, and an Admin Cloud Database Explorer

---

## Technology Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS, Radix UI / shadcn-style components, Lucide React, React Router, React Hook Form, Zod, Recharts
- **Serverless Backend:** Firebase Authentication, Cloud Firestore, Firebase Cloud Functions v2, Firebase Storage, Firebase App Check, Firebase Hosting
- **Testing:** Vitest, React Testing Library, Playwright, Firebase Emulator Suite

---

## Local Development Setup

### 1. Install Dependencies
```bash
npm install
npm --prefix functions install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and add your Firebase Web App credentials:
```bash
cp .env.example .env
```

> **Demo Sandbox Mode:** If `VITE_FIREBASE_*` credentials are omitted, PROCTORA automatically runs in an isolated browser Demo Sandbox Mode (clearly labeled in the header) with sample students, exams, and server-simulated security workflows so you can evaluate every page immediately.

### 3. Start Frontend Dev Server
```bash
npm run dev
```

### 4. Start Firebase Emulator Suite (Optional Local Backend)
Requires Java 17+ and Firebase CLI (`npm i -g firebase-tools`):
```bash
# In .env set VITE_USE_EMULATORS=true
npm --prefix functions run build
firebase emulators:start
```

---

## Firebase Serverless Backend Deployment

### 1. Initialize & Link Firebase Project
```bash
npm install -g firebase-tools
firebase login
firebase use --add   # Select your Firebase project ID
```

### 2. Deploy Firestore Rules, Indexes, and Storage Rules
```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

### 3. Build & Deploy Cloud Functions
```bash
npm --prefix functions run build
firebase deploy --only functions
```

### 4. Bootstrap First Administrator Account (Privileged CLI Only)
Public admin registration is intentionally disabled. Run `seedAdmin.ts` with a Firebase service account (`GOOGLE_APPLICATION_CREDENTIALS` pointing to your downloaded service account JSON):
```bash
cd functions
set GOOGLE_APPLICATION_CREDENTIALS=path\to\serviceAccountKey.json
npm run seed:admin -- --email admin@institution.edu --password "StrongAdminPassword1!" --name "Dr. Ananya Rao"
```

### 5. Enable Firebase App Check (Recommended)
1. Open **Firebase Console → App Check → Apps** and register your web app with **reCAPTCHA v3**.
2. Set `VITE_FIREBASE_RECAPTCHA_SITE_KEY` in `.env` (and in GitHub Actions Secrets for GitHub Pages).

### 6. Optional: Deploy Frontend to Firebase Hosting
```bash
npm run build:firebase
firebase deploy --only hosting
```

---

## GitHub Pages Deployment (Frontend) + Firebase (Backend)

PROCTORA includes a pre-configured GitHub Pages build (`scripts/build-gh-pages.mjs` with `/proctora/` base path, `404.html` SPA fallback, and `.nojekyll`) and GitHub Actions workflow (`.github/workflows/deploy-gh-pages.yml`).

### Connect Your Firebase Backend to GitHub Pages
1. Go to your GitHub repository **Settings → Secrets and variables → Actions**.
2. Add the following Repository Secrets from your Firebase Web App config:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_MEASUREMENT_ID` (optional)
   - `VITE_FIREBASE_RECAPTCHA_SITE_KEY` (optional)
3. Under **Settings → Pages**, set **Source** to **GitHub Actions** (or **Deploy from a branch** → `gh-pages`).
4. Add your GitHub Pages domain (`kaushalboii.github.io`) to **Firebase Console → Authentication → Settings → Authorized domains** so Firebase Auth sign-in works from GitHub Pages.

### Manual GitHub Pages Publish Command
```bash
npm run deploy:gh-pages
```

---

## Testing

```bash
# TypeScript check
npm run lint

# Vitest unit & integration tests
npm test

# Cloud Functions TypeScript build
npm --prefix functions run build

# Playwright end-to-end tests
npx playwright install chromium
npm run test:e2e
```
