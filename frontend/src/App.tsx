import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet, useParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Header } from '@/components/Header';
import { ManagementLayout } from '@/components/layout/ManagementLayout';
import { Home } from '@/pages/Home';
import { ApplicationLinksPage } from '@/pages/management/ApplicationLinksPage';
import { LinkDetailsPage } from '@/pages/management/LinkDetailsPage';
import { CandidatesPage } from '@/pages/management/CandidatesPage';
import { CandidateDossierPage } from '@/pages/management/CandidateDossierPage';
import { TemplatesPage } from '@/pages/management/TemplatesPage';
import { AnalyticsPage } from '@/pages/management/AnalyticsPage';
import { LoginPage } from '@/pages/LoginPage';

import { LanguageSelection } from '@/pages/LanguageSelection';
import { CandidateSessionEntry } from '@/pages/CandidateSessionEntry';
import { PersonalIdentityForm } from '@/pages/PersonalIdentityForm';
import { AddressDetailsForm } from '@/pages/AddressDetailsForm';
import { DocumentReadinessForm } from '@/pages/DocumentReadinessForm';
import { JobPreferencesForm } from '@/pages/JobPreferencesForm';
import { ApplicationReview } from '@/pages/ApplicationReview';
import { ApplicationSuccess } from '@/pages/ApplicationSuccess';
import { ApplicationInactive } from '@/pages/ApplicationInactive';
import { ApplyLanding } from '@/pages/ApplyLanding';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5,
    },
  },
});

/**
 * CandidateLayout:
 * Preserves the isolated candidate-facing onboarding surface with its
 * original brand header, independent canvas, and zero management navigation.
 */
import { ErrorBoundary } from '@/components/common/ErrorBoundary';

const RegistrationRedirect: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  return <Navigate to={token ? `/apply/${token}` : '/apply'} replace />;
};

const CandidateLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header />
      <main className="flex-1">
        <ErrorBoundary
          fallbackTitle="Application Page Error"
          fallbackMessage="An unexpected error occurred while displaying this page. Please refresh or retry."
        >
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Routes>
          {/* ======================================================== */}
          {/* 1. MANAGEMENT APPLICATION SHELL (PHASE 1 ROUTES)         */}
          {/* ======================================================== */}
          <Route element={<ManagementLayout />}>
            {/* Primary Dashboard Route */}
            <Route path="/" element={<Home />} />
            <Route path="/dashboard" element={<Navigate to="/" replace />} />

            {/* Management Modules */}
            <Route path="/links" element={<ApplicationLinksPage />} />
            <Route path="/links/:id" element={<LinkDetailsPage />} />
            <Route path="/candidates" element={<CandidatesPage />} />
            <Route path="/candidates/:id" element={<CandidateDossierPage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<Navigate to="/" replace />} />
          </Route>

          {/* ======================================================== */}
          {/* AUTHENTICATION ROUTE                                     */}
          {/* ======================================================== */}
          <Route path="/login" element={<LoginPage />} />

          {/* ======================================================== */}
          {/* 2. CANDIDATE-FACING ONBOARDING FLOW (100% PRESERVED)     */}
          {/* ======================================================== */}
          <Route element={<CandidateLayout />}>
            <Route path="/apply" element={<ApplyLanding />} />
            <Route path="/apply/new" element={<ApplyLanding />} />
            <Route path="/apply/:token" element={<CandidateSessionEntry />} />
            <Route path="/apply/:token/language" element={<LanguageSelection />} />
            <Route path="/apply/:token/step-1" element={<PersonalIdentityForm />} />
            <Route path="/apply/:token/step-2" element={<AddressDetailsForm />} />
            <Route path="/apply/:token/step-3" element={<DocumentReadinessForm />} />
            <Route path="/apply/:token/step-4" element={<JobPreferencesForm />} />
            <Route path="/apply/:token/review" element={<ApplicationReview />} />
            <Route path="/apply/:token/success" element={<ApplicationSuccess />} />
            <Route path="/apply/:token/inactive" element={<ApplicationInactive />} />
            <Route path="/registration/:token" element={<RegistrationRedirect />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </QueryClientProvider>
  );
};

export default App;
