import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Link2,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  Plus,
  RefreshCw,
  Eye,
  Copy,
  Check,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { applicationService } from '@/services/applicationService';
import type { ApplicationLinkItem } from '@/types';
import { getFullLinkUrl, usePublicBaseUrl } from '@/utils/urlHelper';
import {
  Button,
  Input,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  Modal,
  EmptyState,
  SkeletonRow,
} from '@/components/ui';

export const Home: React.FC = () => {
  const navigate = useNavigate();
  usePublicBaseUrl();

  // Core Data States
  const [links, setLinks] = useState<ApplicationLinkItem[]>([]);

  // Loading & Error States
  const [isLoadingLinks, setIsLoadingLinks] = useState(true);
  const [linksError, setLinksError] = useState<string | null>(null);

  // Quick Provisioning State (Inline Card)
  const [quickTitle, setQuickTitle] = useState('');
  const [quickMultiUse, setQuickMultiUse] = useState(true);
  const [isCreatingQuick, setIsCreatingQuick] = useState(false);
  const [quickCreateError, setQuickCreateError] = useState<string | null>(null);
  const [quickCreatedLink, setQuickCreatedLink] = useState<ApplicationLinkItem | null>(null);
  const [copiedQuickUrl, setCopiedQuickUrl] = useState(false);

  // Campaign Deletion State
  const [campaignToDelete, setCampaignToDelete] = useState<ApplicationLinkItem | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Campaign Status Change State
  const [statusModalCampaign, setStatusModalCampaign] = useState<ApplicationLinkItem | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // 1. Fetch Application Links
  const fetchLinks = useCallback(async () => {
    setIsLoadingLinks(true);
    setLinksError(null);
    try {
      const res = await applicationService.listLinks(0, 100);
      setLinks(res.items || []);
    } catch (err: any) {
      const status = err?.response?.status;
      let msg = err?.response?.data?.detail || err?.message || 'Failed to load campaign data.';
      if (status === 502 || (typeof msg === 'string' && msg.includes('502'))) {
        msg = 'Backend service is unreachable (HTTP 502 Bad Gateway). Please verify that the backend server is running on port 8004.';
      } else if (status === 503) {
        msg = 'Backend service is temporarily unavailable (HTTP 503).';
      } else if (err?.code === 'ERR_NETWORK' || !err?.response) {
        msg = 'Unable to connect to backend server. Please verify network connectivity and server status.';
      }
      setLinksError(msg);
    } finally {
      setIsLoadingLinks(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchLinks();
  }, [fetchLinks]);

  // 3. Derived KPI Metrics (Real Backend Data Only - No Drafts Allowed)
  const kpiMetrics = useMemo(() => {
    const activeCampaigns = links.filter((l) => (l.status || '').toUpperCase() === 'ACTIVE').length;
    const totalSubmissions = links.reduce((acc, l) => acc + (l.total_submissions || 0), 0);
    const completionRate = totalSubmissions > 0 ? 100 : 0;

    return {
      activeCampaigns,
      totalSubmissions,
      completionRate,
      totalCampaigns: links.length,
    };
  }, [links]);

  // 4. Top Recruitment Campaigns (Top 5 sorted by total_submissions descending)
  const topCampaigns = useMemo(() => {
    return [...links]
      .sort((a, b) => (b.total_submissions || 0) - (a.total_submissions || 0))
      .slice(0, 5);
  }, [links]);

  // 5. Handle Inline Quick Provisioning Submit
  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = quickTitle.trim();
    if (!trimmedTitle) {
      setQuickCreateError('Campaign Title is required.');
      return;
    }
    setIsCreatingQuick(true);
    setQuickCreateError(null);
    try {
      const created = await applicationService.createLink({
        title: trimmedTitle,
        is_multi_use: quickMultiUse,
      });
      setQuickCreatedLink(created);
      setQuickTitle('');
      setQuickMultiUse(true);
      await fetchLinks();
    } catch (err: any) {
      setQuickCreateError(
        err?.response?.data?.detail || err?.message || 'Failed to create application link.'
      );
    } finally {
      setIsCreatingQuick(false);
    }
  };

  // Modal navigation helpers
  // 6. Handle Campaign Deletion
  const handleConfirmDelete = async () => {
    if (!campaignToDelete) return;
    setIsDeleting(true);
    try {
      await applicationService.deleteLink(campaignToDelete.id);
      setActionFeedback({
        type: 'success',
        message: `Campaign "${campaignToDelete.title || `#${campaignToDelete.id}`}" was deleted successfully.`
      });
      setDeleteModalOpen(false);
      setCampaignToDelete(null);
      // Refresh campaign list
      await fetchLinks();
      setTimeout(() => {
        setActionFeedback(null);
      }, 4000);
    } catch (err: any) {
      const errorMsg = err?.response?.data?.detail || err?.message || 'Failed to delete campaign.';
      setActionFeedback({
        type: 'error',
        message: errorMsg
      });
      setDeleteModalOpen(false);
      setCampaignToDelete(null);
      setTimeout(() => {
        setActionFeedback(null);
      }, 6000);
    } finally {
      setIsDeleting(false);
    }
  };

  // 8. Handle Campaign Status Toggle
  const handleConfirmStatusChange = async () => {
    if (!statusModalCampaign) return;
    setIsUpdatingStatus(true);
    const currentIsActive = (statusModalCampaign.status || '').toUpperCase() === 'ACTIVE';
    const targetStatus = currentIsActive ? 'INACTIVE' : 'ACTIVE';
    try {
      await applicationService.updateLinkStatus(statusModalCampaign.id, targetStatus);
      setActionFeedback({
        type: 'success',
        message: `Campaign "${statusModalCampaign.title || `#${statusModalCampaign.id}`}" is now ${targetStatus}.`
      });
      setStatusModalCampaign(null);
      await fetchLinks();
      setTimeout(() => {
        setActionFeedback(null);
      }, 5000);
    } catch (err: any) {
      const errorMsg = err?.response?.data?.detail || err?.message || 'Failed to update campaign status.';
      setActionFeedback({
        type: 'error',
        message: errorMsg
      });
      setTimeout(() => {
        setActionFeedback(null);
      }, 6000);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-10 xl:px-12 py-6 sm:py-8 space-y-6">
      {/* 1. EXECUTIVE COMMAND HERO BAR */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-gradient-to-r from-[#0A1128] via-[#0F1E3D] to-[#0A1128] p-6 sm:p-8 text-white shadow-xl shadow-slate-950/15">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 h-64 w-64 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-20 h-48 w-48 rounded-full bg-amber-500/15 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-0.5 text-[11px] font-bold text-amber-300 border border-amber-400/35">
                <Sparkles className="h-3 w-3 text-amber-400" />
                Operations Command Center
              </span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Recruitment Operations Hub
            </h1>
          </div>

          <div className="flex items-center shrink-0">
            <Button
              variant="primary"
              size="md"
              icon={<Plus className="h-4 w-4 sm:h-5 sm:w-5" />}
              onClick={() => {
                navigate('/links', { state: { openCreateModal: true } });
              }}
              className="dashboard-btn-new-link px-6 sm:px-7 py-2.5 sm:py-3 min-h-[44px] sm:min-h-[46px] text-xs sm:text-sm font-bold gap-2.5 sm:gap-3 rounded-xl sm:rounded-2xl bg-gradient-to-r from-blue-600 via-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white shadow-lg shadow-blue-600/35 hover:shadow-xl hover:shadow-blue-600/40 border border-blue-400/30 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200 ease-out whitespace-nowrap"
            >
              New Application Link
            </Button>
          </div>
        </div>
      </div>

      {/* 2. KPI DETAIL CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Active Campaigns (Cyan Accent) */}
        <div className="kpi-card bg-gradient-to-br from-sky-50/70 via-white to-sky-50/30 border border-sky-200/70 border-l-4 border-l-sky-500 rounded-xl p-4 sm:p-4.5 flex flex-col justify-between h-full min-h-[115px] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="h-2 w-2 rounded-full animate-pulse bg-cyan-400 shrink-0"
                style={{ boxShadow: '0 0 8px rgba(6, 182, 212, 0.8)' }}
              />
              <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/90 tracking-wider uppercase truncate">
                Active Campaigns
              </span>
            </div>
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-sky-100/80 border border-sky-200/60 flex items-center justify-center shrink-0 text-sky-600 shadow-2xs">
              <Link2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-foreground">
              {isLoadingLinks ? '—' : kpiMetrics.activeCampaigns}
            </div>
          </div>
          <div className="mt-1 text-xs text-muted-foreground truncate flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shrink-0" />
            <span>
              {isLoadingLinks
                ? 'Loading campaigns...'
                : `${kpiMetrics.totalCampaigns} total links registered`}
            </span>
          </div>
        </div>

        {/* Card 2: Completed Submissions (Green Accent) */}
        <div className="kpi-card bg-gradient-to-br from-emerald-50/70 via-white to-emerald-50/30 border border-emerald-200/70 border-l-4 border-l-emerald-500 rounded-xl p-4 sm:p-4.5 flex flex-col justify-between h-full min-h-[115px] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="h-2 w-2 rounded-full animate-pulse bg-emerald-400 shrink-0"
                style={{ boxShadow: '0 0 8px rgba(16, 185, 129, 0.8)' }}
              />
              <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/90 tracking-wider uppercase truncate">
                Completed Submissions
              </span>
            </div>
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-emerald-100/80 border border-emerald-200/60 flex items-center justify-center shrink-0 text-emerald-600 shadow-2xs">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-foreground">
              {isLoadingLinks ? '—' : kpiMetrics.totalSubmissions}
            </div>
          </div>
          <div className="mt-1 text-xs text-muted-foreground truncate flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span>Full candidate dossiers completed</span>
          </div>
        </div>

        {/* Card 3: Complete Registrations (Purple Accent) */}
        <div className="kpi-card bg-gradient-to-br from-purple-50/70 via-white to-purple-50/30 border border-purple-200/70 border-l-4 border-l-purple-500 rounded-xl p-4 sm:p-4.5 flex flex-col justify-between h-full min-h-[115px] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="h-2 w-2 rounded-full animate-pulse bg-purple-400 shrink-0"
                style={{ boxShadow: '0 0 8px rgba(168, 85, 247, 0.8)' }}
              />
              <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/90 tracking-wider uppercase truncate">
                Complete Registrations
              </span>
            </div>
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-purple-100/80 border border-purple-200/60 flex items-center justify-center shrink-0 text-purple-600 shadow-2xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-foreground">
              {isLoadingLinks ? '—' : kpiMetrics.totalSubmissions}
            </div>
          </div>
          <div className="mt-1 text-xs text-muted-foreground truncate flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-purple-400 shrink-0" />
            <span>100% complete dossiers verified</span>
          </div>
        </div>

        {/* Card 4: Completion Rate (Blue Accent) */}
        <div className="kpi-card bg-gradient-to-br from-indigo-50/70 via-white to-indigo-50/30 border border-indigo-200/70 border-l-4 border-l-indigo-500 rounded-xl p-4 sm:p-4.5 flex flex-col justify-between h-full min-h-[115px] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="h-2 w-2 rounded-full animate-pulse bg-blue-400 shrink-0"
                style={{ boxShadow: '0 0 8px rgba(59, 130, 246, 0.8)' }}
              />
              <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/90 tracking-wider uppercase truncate">
                Completion Rate
              </span>
            </div>
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-indigo-100/80 border border-indigo-200/60 flex items-center justify-center shrink-0 text-indigo-600 shadow-2xs">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-foreground">
              {isLoadingLinks ? '—' : `${kpiMetrics.completionRate}%`}
            </div>
          </div>
          <div className="mt-1 text-xs text-muted-foreground truncate flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400 shrink-0" />
            <span>Zero incomplete drafts allowed</span>
          </div>
        </div>
      </div>

      {/* 3. PRIMARY OPERATIONS WORKSPACE (MODERATE WIDTH, VERTICALLY STACKED, 20PX GAP) */}
      <div className="w-full max-w-5xl xl:max-w-6xl mx-auto space-y-5">
        {/* TOP RECRUITMENT CAMPAIGNS (COMPACT) */}
        <Card className="w-full shadow-subtle border border-border/80 rounded-2xl overflow-hidden">
          <div>
            <CardHeader className="px-5 sm:px-6 py-3 border-b border-border/60 flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="text-base font-bold text-slate-900">Top Recruitment Campaigns</CardTitle>
                <CardDescription className="text-xs text-slate-500 mt-0.5">
                  Highest volume candidate intake drives ranked by completed submissions.
                </CardDescription>
              </div>
              <Link
                to="/links"
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors inline-flex items-center gap-1 shrink-0"
              >
                <span>View All Campaigns</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>

            {/* Action Feedback Banner */}
            {actionFeedback && (
              <div
                className={`mx-5 my-2.5 p-3 rounded-xl border text-xs flex items-center justify-between gap-2 animate-in fade-in ${actionFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
              >
                <div className="flex items-center gap-2">
                  {actionFeedback.type === 'success' ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  )}
                  <span className="font-medium">{actionFeedback.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActionFeedback(null)}
                  className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Error banner if links fail but previous items exist */}
            {linksError && topCampaigns.length > 0 && (
              <div className="mx-5 my-2.5 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{linksError}</span>
                </div>
                <Button variant="secondary" size="sm" onClick={() => fetchLinks()} className="h-7 px-2.5 text-xs">
                  Retry
                </Button>
              </div>
            )}

            {/* Loading Skeleton */}
            {isLoadingLinks && links.length === 0 ? (
              <div className="p-3.5 space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <SkeletonRow key={i} columns={5} />
                ))}
              </div>
            ) : linksError && topCampaigns.length === 0 ? (
              <div className="py-6 px-4 flex flex-col items-center justify-center text-center">
                <div className="h-10 w-10 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center mb-2 text-rose-600">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <h3 className="font-heading font-bold text-slate-900 text-sm mb-1">
                  Failed to Load Recruitment Campaigns
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mb-3 leading-relaxed">
                  {linksError}
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  icon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => fetchLinks()}
                  className="dashboard-btn-retry px-5 py-2 min-h-[38px] text-xs font-semibold gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white shadow-sm shadow-blue-600/25 hover:shadow-md border border-blue-400/25 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 whitespace-nowrap"
                >
                  Retry Connection
                </Button>
              </div>
            ) : topCampaigns.length === 0 ? (
              <div className="py-6 px-4">
                <EmptyState
                  icon={<Link2 className="h-5 w-5" />}
                  title="No recruitment campaigns created yet"
                  description="Provision your first candidate application link to start gathering candidate submissions."
                  action={
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Plus className="h-3.5 w-3.5" />}
                      onClick={() => {
                        navigate('/links', { state: { openCreateModal: true } });
                      }}
                      className="h-8 text-xs px-3"
                    >
                      Create Application Link
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table className="rounded-none border-0 shadow-none">
                  <TableHeader>
                    <TableRow className="bg-slate-50/70 border-b border-slate-200/80">
                      <TableHead className="h-8 py-1.5 px-4 text-[11px] font-semibold text-slate-700 w-[42%] min-w-[180px]">
                        Campaign
                      </TableHead>
                      <TableHead className="h-8 py-1.5 px-3 text-[11px] font-semibold text-slate-700 text-center w-[13%] min-w-[75px]">
                        Applicants
                      </TableHead>
                      <TableHead className="h-8 py-1.5 px-3 text-[11px] font-semibold text-slate-700 text-center w-[13%] min-w-[75px]">
                        Submitted
                      </TableHead>
                      <TableHead className="h-8 py-1.5 px-3 text-[11px] font-semibold text-slate-700 text-center w-[16%] min-w-[120px]">
                        STATUS
                      </TableHead>
                      <TableHead className="h-8 py-1.5 px-3 text-[11px] font-semibold text-slate-700 text-center w-[16%] min-w-[140px]">
                        Action
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {topCampaigns.map((camp) => (
                      <TableRow key={camp.id} className="hover:bg-slate-50/70">
                        {/* Campaign Title & Status */}
                        <TableCell className="py-2.5 px-4">
                          <div className="space-y-0.5">
                            <div className="font-semibold text-slate-900 truncate max-w-sm text-xs">
                              {camp.title || `Application Link #${camp.id}`}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] text-slate-400">
                                #{camp.id}
                              </span>
                              <span className="text-[10px] text-slate-300">•</span>
                              <span className="font-mono text-[10px] text-slate-400 truncate max-w-[180px]">
                                {camp.token}
                              </span>
                            </div>
                          </div>
                        </TableCell>

                        {/* Total Applicants */}
                        <TableCell className="py-2.5 px-3 text-center font-semibold text-slate-800 text-xs tabular-nums">
                          {camp.total_applicants || 0}
                        </TableCell>

                        {/* Submissions */}
                        <TableCell className="py-2.5 px-3 text-center font-semibold text-emerald-700 text-xs tabular-nums">
                          {camp.total_submissions || 0}
                        </TableCell>

                        {/* Status: Active / Inactive Toggle */}
                        <TableCell className="py-2.5 px-3 text-center whitespace-nowrap align-middle">
                          <div className="flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => setStatusModalCampaign(camp)}
                              className={`inline-flex items-center justify-center gap-1.5 h-7 px-3 rounded-full text-xs font-semibold border transition-all duration-200 shadow-2xs hover:shadow-xs cursor-pointer ${
                                (camp.status || '').toUpperCase() === 'ACTIVE'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100 hover:border-emerald-400'
                                  : 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100 hover:border-rose-400'
                              }`}
                              title={`Click to set campaign to ${(camp.status || '').toUpperCase() === 'ACTIVE' ? 'Inactive' : 'Active'}`}
                            >
                              <span
                                className={`h-2 w-2 rounded-full shrink-0 ${
                                  (camp.status || '').toUpperCase() === 'ACTIVE' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                                }`}
                              />
                              <span>{(camp.status || '').toUpperCase() === 'ACTIVE' ? 'Active' : 'Inactive'}</span>
                            </button>
                          </div>
                        </TableCell>

                        {/* Action: View & Delete (Centered) */}
                        <TableCell className="py-2.5 px-3 text-center whitespace-nowrap align-middle">
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={<Eye className="h-3 w-3" />}
                              onClick={() => navigate(`/links/${camp.id}`)}
                              className="h-7 px-2.5 text-[11px]"
                            >
                              View
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              icon={<Trash2 className="h-3 w-3" />}
                              onClick={() => {
                                setCampaignToDelete(camp);
                                setDeleteModalOpen(true);
                              }}
                              className="h-7 px-2.5 text-[11px] bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800 border-rose-200"
                            >
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>

          <div className="px-5 sm:px-6 py-2.5 border-t border-slate-100 bg-slate-50/40 rounded-b-2xl flex items-center justify-between text-[11px] sm:text-xs text-slate-500">
            <span>Showing top 5 recruitment campaigns</span>
            <Link
              to="/links"
              className="font-semibold text-indigo-600 hover:text-indigo-800 transition-colors inline-flex items-center gap-1"
            >
              <span>Manage all application links</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>

        {/* CREATE APPLICATION LINK (COMPACT) */}
        <Card className="w-full shadow-subtle border border-border/80 rounded-2xl overflow-hidden">
          <div>
            <CardHeader className="px-5 sm:px-6 py-3 border-b border-border/60">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold text-slate-900">Create Application Link</CardTitle>
                  <CardDescription className="text-xs text-slate-500 mt-0.5">
                    Generate a dedicated candidate intake URL and printable QR code for fast distribution.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-5 sm:p-6">
              {!quickCreatedLink ? (
                <form onSubmit={handleQuickSubmit} className="space-y-4">
                  {/* Campaign Title / Purpose (Full Width) */}
                  <div className="w-full space-y-1.5">
                    <label
                      htmlFor="quick-link-title"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Campaign Title / Drive Purpose <span className="text-rose-500 font-bold">*</span>
                    </label>
                    <Input
                      id="quick-link-title"
                      value={quickTitle}
                      onChange={(e) => {
                        setQuickTitle(e.target.value);
                        if (quickCreateError) setQuickCreateError(null);
                      }}
                      placeholder="e.g. Pune Warehouse Walk-in Drive, Security Division..."
                      disabled={isCreatingQuick}
                      className={`h-10 text-xs sm:text-sm w-full ${quickCreateError ? 'border-rose-400 focus:border-rose-500' : ''}`}
                    />
                  </div>

                  {quickCreateError && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                      <span>{quickCreateError}</span>
                    </div>
                  )}

                  {/* Bottom Action Footer inside Form */}
                  <div className="flex items-center justify-end pt-3 border-t border-slate-100">
                    <Button
                      variant="primary"
                      type="submit"
                      className="dashboard-btn-generate-link w-full sm:w-auto px-5 sm:px-6 py-2 min-h-[40px] sm:min-h-[42px] text-xs sm:text-sm font-semibold gap-2 rounded-xl shadow-md shadow-blue-600/25 hover:shadow-lg hover:shadow-blue-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 justify-center shrink-0 cursor-pointer whitespace-nowrap"
                      isLoading={isCreatingQuick}
                      icon={<Plus className="h-4 w-4 shrink-0" />}
                    >
                      Generate Link &amp; QR
                    </Button>
                  </div>
                </form>
              ) : (
                /* Immediate Generated Success State */
                <div className="p-3.5 sm:p-4 rounded-xl border border-emerald-200 bg-emerald-50/40">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    <div className="md:col-span-4 flex flex-col items-center justify-center p-2.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                      <QRCodeSVG
                        value={getFullLinkUrl(quickCreatedLink.token)}
                        size={140}
                        level="M"
                        includeMargin={true}
                        bgColor="#ffffff"
                        fgColor="#000000"
                      />
                      <span className="font-semibold text-slate-800 text-xs mt-1.5 truncate max-w-full">
                        {quickCreatedLink.title || `Drive #${quickCreatedLink.id}`}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                        Token: {quickCreatedLink.token}
                      </span>
                    </div>

                    <div className="md:col-span-8 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-emerald-800 text-xs sm:text-sm font-semibold">
                        <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                        <span>Campaign Ready for Distribution</span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed">
                        Share this dedicated onboarding URL or print the smartphone QR code for candidate walk-in posters.
                      </p>

                      <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-300 rounded-lg shadow-2xs">
                        <input
                          type="text"
                          readOnly
                          value={getFullLinkUrl(quickCreatedLink.token)}
                          className="w-full bg-transparent font-mono text-[11px] text-slate-800 outline-hidden select-all px-1.5 min-w-0"
                        />
                        <Button
                          variant="primary"
                          size="sm"
                          icon={
                            copiedQuickUrl ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )
                          }
                          onClick={() => {
                            navigator.clipboard.writeText(getFullLinkUrl(quickCreatedLink.token));
                            setCopiedQuickUrl(true);
                            setTimeout(() => setCopiedQuickUrl(false), 2000);
                          }}
                          className="px-3 py-1.5 min-h-[32px] text-xs rounded-md font-semibold shrink-0"
                        >
                          {copiedQuickUrl ? 'Copied' : 'Copy'}
                        </Button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setQuickCreatedLink(null);
                            setQuickCreateError(null);
                          }}
                          className="text-xs font-semibold h-8 px-3"
                        >
                          Create Another
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<ExternalLink className="h-3.5 w-3.5" />}
                          onClick={() => navigate(`/links/${quickCreatedLink.id}`)}
                          className="px-3 py-1.5 min-h-[32px] text-xs rounded-md font-semibold"
                        >
                          View Campaign
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </div>
        </Card>
      </div>

      {/* Campaign Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => {
          if (!isDeleting) {
            setDeleteModalOpen(false);
            setCampaignToDelete(null);
          }
        }}
        title="Are you sure you want to delete this campaign?"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 py-1">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-200/80">
              <Trash2 className="h-4.5 w-4.5" />
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-700 font-medium">
                Campaign: <strong className="text-slate-900">{campaignToDelete?.title || `Application Link #${campaignToDelete?.id}`}</strong>
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                This will permanently delete the campaign link and its candidate records. This action cannot be undone.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isDeleting}
              onClick={() => {
                setDeleteModalOpen(false);
                setCampaignToDelete(null);
              }}
              className="h-8 px-3.5 text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              isLoading={isDeleting}
              icon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={handleConfirmDelete}
              className="h-8 px-4 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-sm"
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* Campaign Status Change Confirmation Modal */}
      <Modal
        isOpen={Boolean(statusModalCampaign)}
        onClose={() => {
          if (!isUpdatingStatus) {
            setStatusModalCampaign(null);
          }
        }}
        title={
          statusModalCampaign && (statusModalCampaign.status || '').toUpperCase() === 'ACTIVE'
            ? 'Set Campaign to Inactive?'
            : 'Set Campaign to Active?'
        }
        description={
          statusModalCampaign && (statusModalCampaign.status || '').toUpperCase() === 'ACTIVE'
            ? 'Are you sure you want to set this campaign to Inactive? Its application link and QR code access will be disabled, preventing candidates from opening or submitting the registration form.'
            : 'Are you sure you want to set this campaign to Active? Its application link and QR code will be enabled for candidate registrations.'
        }
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end gap-2.5 w-full">
            <Button
              variant="secondary"
              onClick={() => setStatusModalCampaign(null)}
              disabled={isUpdatingStatus}
              className="h-8 px-3.5 text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmStatusChange}
              isLoading={isUpdatingStatus}
              disabled={isUpdatingStatus}
              className={`h-8 px-4 text-xs font-semibold text-white shadow-sm border-0 ${
                statusModalCampaign && (statusModalCampaign.status || '').toUpperCase() === 'ACTIVE'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {statusModalCampaign && (statusModalCampaign.status || '').toUpperCase() === 'ACTIVE'
                ? 'Yes, Set Inactive'
                : 'Yes, Set Active'}
            </Button>
          </div>
        }
      >
        {statusModalCampaign && (
          <div className="space-y-3 py-1">
            <div className="p-3.5 rounded-xl border border-slate-200/90 bg-slate-50/70 text-slate-700 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 truncate">
                  {statusModalCampaign.title || `Application Link #${statusModalCampaign.id}`}
                </span>
                <span className="font-mono text-[11px] text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200 shrink-0">
                  ID: #{statusModalCampaign.id}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span>Current Status:</span>
                <span
                  className={`font-semibold px-2 py-0.5 rounded-full text-[10px] ${
                    (statusModalCampaign.status || '').toUpperCase() === 'ACTIVE'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {(statusModalCampaign.status || '').toUpperCase() === 'ACTIVE' ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Home;
