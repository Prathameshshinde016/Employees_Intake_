import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BarChart3,
  RefreshCw,
  Link2,
  Users,
  CheckCircle2,
  ShieldCheck,
  CreditCard,
  Languages,
  Briefcase,
  AlertCircle,
  FileCheck2,
} from 'lucide-react';
import { applicationService } from '@/services/applicationService';
import type { ApplicationLinkItem } from '@/types';
import {
  Button,
  MetricCard,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  EmptyState,
  SkeletonRow,
} from '@/components/ui';

// Supported Job Roles based on backend JobRoleEnum
const JOB_ROLE_CONFIG = [
  { value: 'SECURITY_GUARD', label: 'Security Guard' },
  { value: 'CLEANING_HOUSEKEEPING', label: 'Cleaning & Housekeeping' },
  { value: 'DRIVER', label: 'Driver' },
  { value: 'WAREHOUSE_GENERAL_HELPER', label: 'Warehouse & Helper' },
  { value: 'SANITARY_WORKER', label: 'Sanitary Worker' },
  { value: 'OTHER', label: 'Other Roles' },
];

// Supported Languages based on backend LanguageEnum
const LANGUAGE_CONFIG = [
  { value: 'en', label: 'English', native: 'English' },
  { value: 'hi', label: 'Hindi', native: 'हिंदी' },
  { value: 'ta', label: 'Tamil', native: 'தமிழ்' },
  { value: 'te', label: 'Telugu', native: 'తెలుగు' },
  { value: 'bn', label: 'Bengali', native: 'বাংলা' },
  { value: 'mr', label: 'Marathi', native: 'मराठी' },
  { value: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
  { value: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
];

export const AnalyticsPage: React.FC = () => {
  // Loading & Error States
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Core Aggregation State
  const [totalLinksCount, setTotalLinksCount] = useState(0);
  const [links, setLinks] = useState<ApplicationLinkItem[]>([]);
  const [totalCandidates, setTotalCandidates] = useState(0);

  // Distributions State
  const [roleCounts, setRoleCounts] = useState<Record<string, number>>({});
  const [languageCounts, setLanguageCounts] = useState<Record<string, number>>({});

  // KYC Readiness State
  const [panCount, setPanCount] = useState(0);
  const [bankCount, setBankCount] = useState(0);
  const [bothKycCount, setBothKycCount] = useState(0);

  const fetchAnalyticsData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // 1. Fetch Application Links for Funnel & Submissions
      const linksRes = await applicationService.listLinks(0, 100);
      setLinks(linksRes.items || []);
      setTotalLinksCount(linksRes.total || 0);

      // 2. Fetch Total Candidates
      const candidatesRes = await applicationService.listCandidates({ limit: 1 });
      const candidateTotal = candidatesRes.total || 0;
      setTotalCandidates(candidateTotal);

      // 3. Concurrently Fetch Real Job Role Counts (using supported backend query param)
      const rolePromises = JOB_ROLE_CONFIG.map(async (role) => {
        try {
          const res = await applicationService.listCandidates({ job_role: role.value, limit: 1 });
          return { role: role.value, count: res.total || 0 };
        } catch {
          return { role: role.value, count: 0 };
        }
      });

      // 4. Concurrently Fetch Real Language Counts (using supported backend query param)
      const langPromises = LANGUAGE_CONFIG.map(async (lang) => {
        try {
          const res = await applicationService.listCandidates({ selected_language: lang.value, limit: 1 });
          return { lang: lang.value, count: res.total || 0 };
        } catch {
          return { lang: lang.value, count: 0 };
        }
      });

      // 5. Concurrently Fetch Real KYC Readiness Counts (using supported backend query params)
      const panPromise = applicationService.listCandidates({ has_pan_card: true, limit: 1 });
      const bankPromise = applicationService.listCandidates({ has_active_bank_account: true, limit: 1 });
      const bothPromise = applicationService.listCandidates({
        has_pan_card: true,
        has_active_bank_account: true,
        limit: 1,
      });

      const [roleResults, langResults, panRes, bankRes, bothRes] = await Promise.all([
        Promise.all(rolePromises),
        Promise.all(langPromises),
        panPromise,
        bankPromise,
        bothPromise,
      ]);

      // Map Role Counts
      const rolesMap: Record<string, number> = {};
      roleResults.forEach((r) => {
        rolesMap[r.role] = r.count;
      });
      setRoleCounts(rolesMap);

      // Map Language Counts
      const langsMap: Record<string, number> = {};
      langResults.forEach((l) => {
        langsMap[l.lang] = l.count;
      });
      setLanguageCounts(langsMap);

      // Map KYC Counts
      setPanCount(panRes.total || 0);
      setBankCount(bankRes.total || 0);
      setBothKycCount(bothRes.total || 0);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          'Failed to load operational analytics. Please verify backend connection.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalyticsData();
  }, [fetchAnalyticsData]);

  // Funnel & Completion Calculations
  const funnelMetrics = useMemo(() => {
    const totalSubmissions = links.reduce((acc, l) => acc + (l.total_submissions || 0), 0);
    return {
      totalSubmissions,
      completionRate: 100,
    };
  }, [links]);

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-5 sm:py-6 space-y-4 sm:space-y-5">
      {/* 1. PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-3.5 sm:pb-4 border-b border-slate-200/90">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 border border-indigo-200">
              <BarChart3 className="h-3 w-3 text-indigo-600" />
              Operational Intelligence
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs font-semibold text-slate-500">
              Database Telemetry
            </span>
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Recruitment Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
            Real-time candidate pipeline metrics, regional language diversity, and KYC compliance telemetry calculated from live database records.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
          <Button
            variant="secondary"
            icon={<RefreshCw className={`h-4 w-4 shrink-0 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={fetchAnalyticsData}
            disabled={isLoading}
            title="Refresh analytics data"
            className="h-auto min-h-[42px] px-[24px] py-[12px] rounded-[10px] gap-2 text-xs sm:text-sm font-semibold inline-flex items-center justify-center shadow-2xs hover:shadow-xs hover:border-slate-300 hover:bg-slate-50 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200 ease-out whitespace-nowrap"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* ERROR BANNER */}
      {error && (
        <div className="p-3 sm:py-2.5 sm:px-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <Button
            variant="secondary"
            onClick={fetchAnalyticsData}
            className="h-auto min-h-[42px] px-[26px] py-[12px] rounded-[10px] gap-2 text-xs sm:text-sm font-semibold inline-flex items-center justify-center shadow-2xs hover:shadow-xs hover:border-slate-300 hover:bg-slate-50 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200 ease-out whitespace-nowrap"
          >
            Retry
          </Button>
        </div>
      )}

      {/* 2. KPI SUMMARY PULSE STRIP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <MetricCard
          variant="blue"
          label="Registered Candidates"
          value={isLoading ? '—' : totalCandidates}
          icon={<Users className="h-4 w-4" />}
          subtext="Total unique applicant records"
          className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl h-full"
        />
        <MetricCard
          variant="green"
          label="Completed Submissions"
          value={isLoading ? '—' : funnelMetrics.totalSubmissions}
          icon={<CheckCircle2 className="h-4 w-4" />}
          subtext="Completed applicant dossiers submitted"
          className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl h-full"
        />
        <MetricCard
          variant="purple"
          label="Complete Registrations"
          value={isLoading ? '—' : totalCandidates}
          icon={<FileCheck2 className="h-4 w-4" />}
          subtext="100% complete dossiers verified"
          className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl h-full"
        />
        <MetricCard
          variant="emerald"
          label="Full KYC Deployment Ready"
          value={isLoading ? '—' : bothKycCount}
          icon={<ShieldCheck className="h-4 w-4" />}
          subtext="Possesses both PAN & Bank account"
          className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl h-full"
        />
      </div>

      {/* 3. INTAKE FUNNEL SECTION */}
      <Card className="overflow-hidden">
        <CardHeader className="p-3.5 sm:p-4 pb-2.5 sm:pb-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 mb-0.5">
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Conversion Architecture</span>
          </div>
          <CardTitle>Recruitment Intake Funnel</CardTitle>
          <CardDescription>
            Current aggregate progression from campaign link provisioning to completed candidate submissions.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-3.5 sm:p-4 space-y-3 sm:space-y-3.5">
          {isLoading ? (
            <div className="space-y-2 py-4">
              <SkeletonRow columns={3} />
            </div>
          ) : (
            <>
              {/* 3-Stage Visual Funnel Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                {/* Stage 1: Campaign Links */}
                <div className="p-3.5 sm:p-4 rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/60 via-white to-slate-50 space-y-1.5 shadow-2xs">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-indigo-900 flex items-center gap-1.5">
                      <Link2 className="h-4 w-4 text-indigo-600" />
                      Stage 1: Provisioned Drives
                    </span>
                    <span className="font-mono text-indigo-600 font-bold bg-indigo-100/70 px-2 py-0.5 rounded-full text-[10px]">100%</span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-heading font-extrabold text-slate-900 tabular-nums">
                    {totalLinksCount}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Active recruitment drives registered across branches.
                  </p>
                </div>

                {/* Stage 2: Verified Candidates */}
                <div className="p-3.5 sm:p-4 rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/50 via-white to-slate-50 space-y-1.5 shadow-2xs">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-indigo-900 flex items-center gap-1.5">
                      <FileCheck2 className="h-4 w-4 text-indigo-600" />
                      Stage 2: Verified Candidates
                    </span>
                    <span className="font-mono text-indigo-800 font-bold bg-indigo-100/70 px-2 py-0.5 rounded-full text-[10px]">
                      100%
                    </span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-heading font-extrabold text-indigo-900 tabular-nums">
                    {totalCandidates}
                  </div>
                  <p className="text-xs text-indigo-700 leading-relaxed">
                    Complete candidate dossiers verified with zero missing fields.
                  </p>
                </div>

                {/* Stage 3: Completed Submissions */}
                <div className="p-3.5 sm:p-4 rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/50 via-white to-slate-50 space-y-1.5 shadow-2xs">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Stage 3: Completed Submissions
                    </span>
                    <span className="font-mono text-emerald-800 font-bold bg-emerald-100/70 px-2 py-0.5 rounded-full text-[10px]">
                      {funnelMetrics.completionRate}%
                    </span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-heading font-extrabold text-emerald-900 tabular-nums">
                    {funnelMetrics.totalSubmissions}
                  </div>
                  <p className="text-xs text-emerald-700 leading-relaxed">
                    Completed dossiers submitted for operational placement.
                  </p>
                </div>
              </div>

              {/* Conversion Summary Banner */}
              <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                <div className="space-y-0.5">
                  <span className="font-semibold text-slate-900">
                    Candidate Registration Policy: 100% Completed Only
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Zero drafts permitted — every candidate in the system has passed strict full-form validation across all 4 registration steps.
                  </p>
                </div>
                <div className="flex items-center gap-3.5 sm:gap-4 shrink-0 text-[11px] font-medium">
                  <span className="text-emerald-700 flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    Verified Complete: {funnelMetrics.totalSubmissions}
                  </span>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* 4. TWO-COLUMN DISTRIBUTIONS (JOB ROLES & LANGUAGES) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4 items-stretch">
        {/* ======================================================== */}
        {/* LEFT: JOB ROLE DISTRIBUTION                              */}
        {/* ======================================================== */}
        <Card className="flex flex-col justify-between h-full overflow-hidden">
          <div>
            <CardHeader className="p-3.5 sm:p-4 pb-2.5 sm:pb-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 mb-0.5">
                <Briefcase className="h-3.5 w-3.5" />
                <span>Operational Workforce Demand</span>
              </div>
              <CardTitle>Job Role Distribution</CardTitle>
              <CardDescription>
                Candidate distribution across supported operational role preferences.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-3.5 sm:p-4 space-y-2.5 sm:space-y-3 pt-2 sm:pt-2.5">
              {isLoading ? (
                <div className="space-y-2 py-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <SkeletonRow key={i} columns={3} />
                  ))}
                </div>
              ) : totalCandidates === 0 ? (
                <EmptyState
                  icon={<Briefcase className="h-5 w-5" />}
                  title="No role preferences recorded"
                  description="Role distributions will populate as candidates submit preferences."
                  className="p-5 sm:p-6 my-1"
                />
              ) : (
                <div className="space-y-2.5">
                  {JOB_ROLE_CONFIG.map((role) => {
                    const count = roleCounts[role.value] || 0;
                    const percent =
                      totalCandidates > 0 ? Math.round((count / totalCandidates) * 100) : 0;

                    return (
                      <div key={role.value} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between text-slate-700">
                          <span className="font-semibold text-slate-900">{role.label}</span>
                          <span className="font-mono text-slate-600 tabular-nums">
                            {count} ({percent}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 sm:h-2.5 rounded-full overflow-hidden border border-slate-200/60 p-0.5">
                          <div
                            className="bg-gradient-to-r from-indigo-500 to-violet-600 h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </div>

          <div className="px-3.5 sm:px-4 py-2.5 sm:py-3 border-t border-slate-100 bg-slate-50/40 rounded-b-2xl text-[11px] text-slate-500">
            Applicants may select multiple role preferences during Step 4 onboarding.
          </div>
        </Card>

        {/* ======================================================== */}
        {/* RIGHT: LANGUAGE DISTRIBUTION                             */}
        {/* ======================================================== */}
        <Card className="flex flex-col justify-between h-full overflow-hidden">
          <div>
            <CardHeader className="p-3.5 sm:p-4 pb-2.5 sm:pb-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 mb-0.5">
                <Languages className="h-3.5 w-3.5" />
                <span>Regional Inclusivity</span>
              </div>
              <CardTitle>Language Distribution</CardTitle>
              <CardDescription>
                Application language selected by candidates during initial intake.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-3.5 sm:p-4 space-y-2.5 sm:space-y-3 pt-2 sm:pt-2.5">
              {isLoading ? (
                <div className="space-y-2 py-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <SkeletonRow key={i} columns={3} />
                  ))}
                </div>
              ) : totalCandidates === 0 ? (
                <EmptyState
                  icon={<Languages className="h-5 w-5" />}
                  title="No language preferences recorded"
                  description="Language selections will appear as candidates initiate forms."
                  className="p-5 sm:p-6 my-1"
                />
              ) : (
                <div className="space-y-2">
                  {LANGUAGE_CONFIG.map((lang) => {
                    const count = languageCounts[lang.value] || 0;
                    const percent =
                      totalCandidates > 0 ? Math.round((count / totalCandidates) * 100) : 0;

                    return (
                      <div key={lang.value} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between text-slate-700">
                          <span className="font-semibold text-slate-900">
                            {lang.label}{' '}
                            <span className="font-normal text-slate-500">({lang.native})</span>
                          </span>
                          <span className="font-mono text-slate-600 tabular-nums">
                            {count} ({percent}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 sm:h-2.5 rounded-full overflow-hidden border border-slate-200/60 p-0.5">
                          <div
                            className="bg-gradient-to-r from-emerald-500 to-teal-600 h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </div>

          <div className="px-3.5 sm:px-4 py-2.5 sm:py-3 border-t border-slate-100 bg-slate-50/40 rounded-b-2xl text-[11px] text-slate-500">
            Candidates choose their primary language on Step 0 of onboarding.
          </div>
        </Card>
      </div>

      {/* 5. PAYROLL & KYC STATUTORY READINESS */}
      <Card className="overflow-hidden">
        <CardHeader className="p-3.5 sm:p-4 pb-2.5 sm:pb-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 mb-0.5">
            <FileCheck2 className="h-3.5 w-3.5" />
            <span>Deployment Compliance</span>
          </div>
          <CardTitle>Payroll &amp; KYC Document Readiness</CardTitle>
          <CardDescription>
            Audit of candidate document readiness indicators required for onboarding and payroll enrollment.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-4">
          {isLoading ? (
            <div className="space-y-2 py-4">
              <SkeletonRow columns={3} />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 items-stretch">
              {/* PAN Card Status */}
              <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs flex flex-col justify-between h-full">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <CreditCard className="h-3.5 w-3.5 text-blue-600" />
                      PAN Card Possession
                    </span>
                    <span className="font-mono text-slate-600 font-medium">
                      {totalCandidates > 0 ? `${Math.round((panCount / totalCandidates) * 100)}%` : '0%'}
                    </span>
                  </div>
                  <div className="text-xl font-bold text-slate-900 tabular-nums">
                    {panCount}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      of {totalCandidates} candidates
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-600 h-full rounded-full"
                      style={{
                        width: `${totalCandidates > 0 ? (panCount / totalCandidates) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 pt-1 leading-relaxed">
                  Candidates confirming valid Permanent Account Number self-declaration.
                </p>
              </div>

              {/* Bank Account Status */}
              <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs flex flex-col justify-between h-full">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Active Bank Account
                    </span>
                    <span className="font-mono text-slate-600 font-medium">
                      {totalCandidates > 0 ? `${Math.round((bankCount / totalCandidates) * 100)}%` : '0%'}
                    </span>
                  </div>
                  <div className="text-xl font-bold text-slate-900 tabular-nums">
                    {bankCount}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      of {totalCandidates} candidates
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full"
                      style={{
                        width: `${totalCandidates > 0 ? (bankCount / totalCandidates) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 pt-1 leading-relaxed">
                  Candidates with operative bank account ready for salary disbursement.
                </p>
              </div>

              {/* Both PAN + Bank (Deployment Ready) */}
              <div className="p-3.5 sm:p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-2 text-xs flex flex-col justify-between h-full">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-emerald-900 flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      Complete KYC (Both)
                    </span>
                    <span className="font-mono text-emerald-800 font-medium">
                      {totalCandidates > 0 ? `${Math.round((bothKycCount / totalCandidates) * 100)}%` : '0%'}
                    </span>
                  </div>
                  <div className="text-xl font-bold text-emerald-900 tabular-nums">
                    {bothKycCount}{' '}
                    <span className="text-xs font-normal text-emerald-700">
                      KYC ready
                    </span>
                  </div>
                  <div className="w-full bg-emerald-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full"
                      style={{
                        width: `${totalCandidates > 0 ? (bothKycCount / totalCandidates) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <p className="text-[11px] text-emerald-700 pt-1 leading-relaxed">
                  Candidates immediately deployable with zero onboarding document blockers.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsPage;
