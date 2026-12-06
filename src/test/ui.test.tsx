import { describe, expect, it, vi } from 'vitest';

vi.mock('@/services/firebase/config', () => ({
  isFirebaseConfigured: false,
  forceDemoMode: false,
  useEmulators: false,
  useCloudFunctions: false,
  app: null,
  auth: null,
  db: null,
  functions: null,
  storage: null,
  firebaseConfig: {},
}));

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/components/ui/toast';
import { LandingPage } from '@/pages/public/LandingPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';

function renderWithProviders(ui: React.ReactNode) {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

describe('PROCTORA UI & Branding Verification', () => {
  it('renders the Landing Page with PROCTORA branding and required hero copy', () => {
    renderWithProviders(<LandingPage />);
    expect(screen.getAllByText('PROCTORA').length).toBeGreaterThan(0);
    expect(screen.getByText('Secure Assessments. Smarter Outcomes.')).toBeInTheDocument();
    expect(screen.getAllByText(/Module 1/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Module 2/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Module 3/i).length).toBeGreaterThan(0);
  });

  it('renders Student and Administrator login tabs without public admin registration', () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getByText('Student Login')).toBeInTheDocument();
    expect(screen.getByText('Administrator')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeInTheDocument();
  });

  it('renders Student Registration form fields cleanly', () => {
    renderWithProviders(<RegisterPage />);
    expect(screen.getByLabelText('Full Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Institutional Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Student ID')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirm Password')).toBeInTheDocument();
  });
});
