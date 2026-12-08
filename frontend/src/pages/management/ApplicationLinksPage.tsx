import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Link2,
  Plus,
  RefreshCw,
  Copy,
  Check,
  QrCode,
  Share2,
  Eye,
  Trash2,
  CheckCircle2,
  Users,
  AlertCircle,
  ExternalLink,
  MessageSquare,
  Mail,
  Download,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { applicationService } from '@/services/applicationService';
import type { ApplicationLinkItem } from '@/types';
import { getFullLinkUrl, usePublicBaseUrl } from '@/utils/urlHelper';
import {
  Button,
  Input,
  Select,
  SearchInput,
  Card,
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
import { ShareModal } from '@/components/ShareModal';

type SortOption = 'newest' | 'oldest' | 'most_submitted' | 'most_applicants' | 'title_az';
type TypeFilter = 'all' | 'multi' | 'single';
type StatusFilter = 'all' | 'active' | 'used' | 'expired';

export const ApplicationLinksPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  usePublicBaseUrl();

  // Core Data State
  const [links, setLinks] = useState<ApplicationLinkItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search, Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  // Modals & Action States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [modalStep, setModalStep] = useState<'details' | 'link' | 'qr'>('details');
  const [stepHistory, setStepHistory] = useState<('details' | 'link' | 'qr')[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [isCreatingQR, setIsCreatingQR] = useState(false);
  const [createMode, setCreateMode] = useState<'link' | 'qr'>('link');
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState<ApplicationLinkItem | null>(null);

  // QR Modal State
  const [qrModalLink, setQrModalLink] = useState<ApplicationLinkItem | null>(null);
  const [copiedModalUrl, setCopiedModalUrl] = useState(false);

  // Share Modal State
  const [shareConfig, setShareConfig] = useState<{
    isOpen: boolean;
    title: string;
    url: string;
    mode: 'whatsapp' | 'email';
  }>({
    isOpen: false,
    title: '',
    url: '',
    mode: 'whatsapp',
  });

  // Delete Modal & Action State
  const [deleteTargetLink, setDeleteTargetLink] = useState<ApplicationLinkItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Status Modal & Action State
  const [statusModalCampaign, setStatusModalCampaign] = useState<ApplicationLinkItem | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Auto-dismiss success notification
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  // Auto-open Create Application Link modal when navigated from Dashboard
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const hasQueryFlag =
      searchParams.get('create') === 'true' ||
      searchParams.get('openCreateModal') === 'true' ||
      searchParams.get('new') === 'true';
    const hasStateFlag = Boolean(location.state && (location.state as any).openCreateModal);

    if (hasStateFlag || hasQueryFlag) {
      setCreatedLink(null);
      setCreateError(null);
      setNewTitle('');
      setModalStep('details');
      setStepHistory([]);
      setIsCreateOpen(true);

      // Clean up both state and query param in history so refresh or back-nav will not re-open modal
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.search, navigate, location.pathname]);

  // Fetch Links from existing API
  const fetchLinks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await applicationService.listLinks(0, 100, searchQuery.trim() || undefined);
      setLinks(res.items || []);
      setTotalCount(res.total || 0);
    } catch (err: any) {
      const status = err?.response?.status;
      let msg = err?.response?.data?.detail || err?.message || 'Failed to load application links.';
      if (status === 502 || (typeof msg === 'string' && msg.includes('502'))) {
        msg = 'Backend service is unreachable (HTTP 502 Bad Gateway). Please verify that the backend server is running on port 8004.';
      } else if (status === 503) {
        msg = 'Backend service is temporarily unavailable (HTTP 503).';
      } else if (err?.code === 'ERR_NETWORK' || !err?.response) {
        msg = 'Unable to connect to backend server. Please verify network connectivity and server status.';
      }
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    fetchLinks();
  }, [fetchLinks]);

  // Client-side filtering & sorting for instant reactivity
  const filteredAndSortedLinks = useMemo(() => {
    let result = [...links];

    // Client-side search refinement (title or token)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (item) =>
          (item.title && item.title.toLowerCase().includes(q)) ||
          item.token.toLowerCase().includes(q)
      );
    }

    // Filter by type
    if (typeFilter === 'multi') {
      result = result.filter((item) => item.is_multi_use);
    } else if (typeFilter === 'single') {
      result = result.filter((item) => !item.is_multi_use);
    }

    // Filter by status
    if (statusFilter !== 'all') {
      result = result.filter((item) => item.status.toLowerCase() === statusFilter);
    }

    // Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case 'newest': {
          const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
          return timeB - timeA;
        }
        case 'oldest': {
          const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
          return timeA - timeB;
        }
        case 'most_submitted':
          return (b.total_submissions || 0) - (a.total_submissions || 0);
        case 'most_applicants':
          return (b.total_applicants || 0) - (a.total_applicants || 0);
        case 'title_az': {
          const titleA = a.title || `Application Link #${a.id}`;
          const titleB = b.title || `Application Link #${b.id}`;
          return titleA.localeCompare(titleB);
        }
        default:
          return 0;
      }
    });

    return result;
  }, [links, searchQuery, typeFilter, statusFilter, sortBy]);

  // Metrics summary computed safely from existing backend data
  const metrics = useMemo(() => {
    const totalCampaigns = totalCount;
    const activeCampaigns = links.filter((l) => (l.status || '').toUpperCase() === 'ACTIVE').length;
    const totalApplicants = links.reduce((acc, l) => acc + (l.total_applicants || 0), 0);
    const totalSubmissions = links.reduce((acc, l) => acc + (l.total_submissions || 0), 0);
    return {
      totalCampaigns,
      activeCampaigns,
      totalApplicants,
      totalSubmissions,
    };
  }, [links, totalCount]);

  // Handle Campaign Status Toggle
  const handleConfirmStatusChange = async () => {
    if (!statusModalCampaign) return;
    setIsUpdatingStatus(true);
    const currentIsActive = (statusModalCampaign.status || '').toUpperCase() === 'ACTIVE';
    const targetStatus = currentIsActive ? 'INACTIVE' : 'ACTIVE';
    try {
      await applicationService.updateLinkStatus(statusModalCampaign.id, targetStatus);
      setSuccessMessage(
        `Campaign "${statusModalCampaign.title || `#${statusModalCampaign.id}`}" is now ${targetStatus}.`
      );
      setStatusModalCampaign(null);
      await fetchLinks();
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.message || 'Failed to update campaign status.';
      setError(msg);
      setStatusModalCampaign(null);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Open Share Modal
  const handleOpenShare = (item: ApplicationLinkItem, mode: 'whatsapp' | 'email' = 'whatsapp') => {
    setShareConfig({
      isOpen: true,
      title: item.title || `Application Link #${item.id}`,
      url: getFullLinkUrl(item.token),
      mode,
    });
  };

  // Open Delete Confirmation Modal
  const handleDeleteClick = (item: ApplicationLinkItem) => {
    setDeleteError(null);
    setDeleteTargetLink(item);
  };

  // Confirm and Execute Deletion
  const handleConfirmDelete = async () => {
    if (!deleteTargetLink) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await applicationService.deleteLink(deleteTargetLink.id);
      setDeleteTargetLink(null);
      setSuccessMessage(res.message || 'Application link deleted successfully.');
      await fetchLinks();
    } catch (err: any) {
      const detailMsg = err?.response?.data?.detail || err?.message || 'Failed to delete application link.';
      setDeleteError(detailMsg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Step navigation helpers
  const goToStep = (nextStep: 'details' | 'link' | 'qr') => {
    if (nextStep === modalStep) return;
    setStepHistory((prev) => [...prev, modalStep]);
    setModalStep(nextStep);
    if (nextStep === 'link' || nextStep === 'qr') {
      setCreateMode(nextStep);
    }
  };

  const handleBack = () => {
    setCreateError(null);
    if (stepHistory.length > 0) {
      const nextHistory = [...stepHistory];
      const prevStep = nextHistory.pop()!;
      setStepHistory(nextHistory);
      setModalStep(prevStep);
      if (prevStep === 'link' || prevStep === 'qr') {
        setCreateMode(prevStep);
      }
    } else {
      setModalStep('details');
    }
  };

  const handleResetForNewCreation = () => {
    setCreatedLink(null);
    setNewTitle('');
    setCreateError(null);
    setStepHistory([]);
    setModalStep('details');
    setCreateMode('link');
  };

  // Create or reuse link/QR
  const handleCreate = async (mode: 'link' | 'qr') => {
    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) {
      setCreateError('Campaign Title is required.');
      return;
    }

    setCreateError(null);

    // Reuse existing campaign if already created within this modal session to avoid duplicate clicks
    if (
      createdLink &&
      createdLink.title?.trim().toLowerCase() === trimmedTitle.toLowerCase()
    ) {
      goToStep(mode);
      return;
    }

    // Check if an application link with this title already exists in the table
    const existingInList = links.find(
      (l) => l.title?.trim().toLowerCase() === trimmedTitle.toLowerCase()
    );
    if (existingInList) {
      setCreatedLink(existingInList);
      goToStep(mode);
      return;
    }

    if (mode === 'link') {
      setIsCreatingLink(true);
    } else {
      setIsCreatingQR(true);
    }

    try {
      const created = await applicationService.createLink({
        title: trimmedTitle,
        is_multi_use: true,
      });
      setCreatedLink(created);
      goToStep(mode);
      await fetchLinks();
      setSuccessMessage(`Application link "${created.title || trimmedTitle}" ready.`);
    } catch (err: any) {
      setCreateError(err?.response?.data?.detail || err?.message || 'Failed to create application link.');
    } finally {
      setIsCreatingLink(false);
      setIsCreatingQR(false);
    }
  };

  // Reset filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setStatusFilter('all');
    setSortBy('newest');
  };

  const isFilterActive =
    Boolean(searchQuery.trim()) || typeFilter !== 'all' || statusFilter !== 'all' || sortBy !== 'newest';

  // Download QR SVG from modal
  const handleDownloadSVG = (link: ApplicationLinkItem) => {
    const svgElement = document.getElementById(`modal-qr-${link.id}`);
    if (!svgElement) return;
    const svgData = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    const downloadLink = document.createElement('a');
    downloadLink.href = svgUrl;
    downloadLink.download = `QR_${(link.title || `link_${link.id}`).replace(/[^a-zA-Z0-9_-]/g, '_')}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(svgUrl);
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-5 sm:py-6 space-y-4 sm:space-y-5">
      {/* 1. PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 sm:pb-5 border-b border-border/70">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50/80 px-2.5 py-0.5 text-xs font-semibold text-blue-700 border border-blue-200/60 shadow-2xs">
              <Link2 className="h-3.5 w-3.5 text-blue-600" />
              Campaign Directory
            </span>
            <span className="text-muted-foreground/40">•</span>
            <span className="text-xs font-semibold text-muted-foreground">
              {metrics.totalCampaigns} total recruitment links
            </span>
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
            Application Links
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
            Provision dedicated candidate intake URLs, monitor live form submissions, and generate QR codes for recruitment drives.
          </p>
        </div>

        {/* Primary CTA */}
        <Button
          variant="primary"
          icon={<Plus className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />}
          onClick={() => {
            setCreatedLink(null);
            setCreateError(null);
            setNewTitle('');
            setModalStep('details');
            setStepHistory([]);
            setIsCreateOpen(true);
          }}
          className="dashboard-btn-new-link self-start sm:self-center shrink-0 px-6 sm:px-7 py-2.5 sm:py-3 min-h-[44px] sm:min-h-[46px] text-xs sm:text-sm font-bold gap-2.5 rounded-xl shadow-md shadow-blue-600/25 hover:shadow-lg hover:shadow-blue-600/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200 ease-out whitespace-nowrap justify-center"
        >
          Create Application Link
        </Button>
      </div>

      {/* 2. KPI / SUMMARY STRIP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Total Campaigns */}
        <div className="kpi-card bg-gradient-to-br from-sky-50/70 via-white to-sky-50/30 border border-sky-200/70 border-l-4 border-l-sky-500 rounded-xl p-4 sm:p-4.5 flex flex-col justify-between h-full min-h-[115px] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="h-2 w-2 rounded-full animate-pulse bg-status-info shrink-0"
                style={{ boxShadow: '0 0 8px rgba(14, 165, 233, 0.8)' }}
              />
              <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/90 tracking-wider uppercase truncate">
                Total Campaigns
              </span>
            </div>
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-sky-100/80 border border-sky-200/60 flex items-center justify-center shrink-0 text-sky-600 shadow-2xs">
              <Link2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-foreground">
              {metrics.totalCampaigns}
            </div>
          </div>
          <div className="mt-1 text-xs text-muted-foreground truncate flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-300 shrink-0" />
            <span>Registered intake links</span>
          </div>
        </div>

        {/* Card 2: Active Campaigns */}
        <div className="kpi-card bg-gradient-to-br from-emerald-50/70 via-white to-emerald-50/30 border border-emerald-200/70 border-l-4 border-l-emerald-500 rounded-xl p-4 sm:p-4.5 flex flex-col justify-between h-full min-h-[115px] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="h-2 w-2 rounded-full animate-pulse bg-status-active shrink-0"
                style={{ boxShadow: '0 0 8px rgba(5, 150, 105, 0.8)' }}
              />
              <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/90 tracking-wider uppercase truncate">
                Active Campaigns
              </span>
            </div>
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-emerald-100/80 border border-emerald-200/60 flex items-center justify-center shrink-0 text-emerald-600 shadow-2xs">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-foreground">
              {metrics.activeCampaigns}
            </div>
          </div>
          <div className="mt-1 text-xs text-muted-foreground truncate flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shrink-0" />
            <span>Accepting submissions</span>
          </div>
        </div>

        {/* Card 3: Total Applicants */}
        <div className="kpi-card bg-gradient-to-br from-indigo-50/70 via-white to-indigo-50/30 border border-indigo-200/70 border-l-4 border-l-indigo-500 rounded-xl p-4 sm:p-4.5 flex flex-col justify-between h-full min-h-[115px] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="h-2 w-2 rounded-full animate-pulse bg-indigo-500 shrink-0"
                style={{ boxShadow: '0 0 8px rgba(99, 102, 241, 0.8)' }}
              />
              <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/90 tracking-wider uppercase truncate">
                Total Applicants
              </span>
            </div>
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-indigo-100/80 border border-indigo-200/60 flex items-center justify-center shrink-0 text-indigo-600 shadow-2xs">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-foreground">
              {metrics.totalApplicants}
            </div>
          </div>
          <div className="mt-1 text-xs text-muted-foreground truncate flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-300 shrink-0" />
            <span>Sessions initiated</span>
          </div>
        </div>

        {/* Card 4: Completed Submissions */}
        <div className="kpi-card bg-gradient-to-br from-teal-50/70 via-white to-teal-50/30 border border-teal-200/70 border-l-4 border-l-teal-500 rounded-xl p-4 sm:p-4.5 flex flex-col justify-between h-full min-h-[115px] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="h-2 w-2 rounded-full animate-pulse bg-teal-500 shrink-0"
                style={{ boxShadow: '0 0 8px rgba(20, 184, 166, 0.8)' }}
              />
              <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/90 tracking-wider uppercase truncate">
                Completed Submissions
              </span>
            </div>
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-teal-100/80 border border-teal-200/60 flex items-center justify-center shrink-0 text-teal-600 shadow-2xs">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-foreground">
              {metrics.totalSubmissions}
            </div>
          </div>
          <div className="mt-1 text-xs text-muted-foreground truncate flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-300 shrink-0" />
            <span>Completed candidate dossiers</span>
          </div>
        </div>
      </div>

      {/* 3. OPERATIONAL TOOLBAR */}
      <Card className="p-3 sm:p-3.5 shadow-xs border border-border/80 bg-card rounded-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
          {/* Search Input */}
          <div className="w-full lg:w-72 xl:w-80 min-w-0">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search by title or token..."
            />
          </div>

          {/* Filter Dropdowns & Refresh in one balanced row */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto">
            <div className="flex-1 sm:w-36 sm:flex-none">
              <Select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                aria-label="Filter by usage type"
                className="h-10 text-xs sm:text-sm bg-background border-border"
              >
                <option value="all">All Types</option>
                <option value="multi">Multi-Use</option>
                <option value="single">Single-Use</option>
              </Select>
            </div>

            <div className="flex-1 sm:w-36 sm:flex-none">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                aria-label="Filter by link status"
                className="h-10 text-xs sm:text-sm bg-background border-border"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="used">Used</option>
                <option value="expired">Expired</option>
              </Select>
            </div>

            <div className="flex-1 sm:w-40 sm:flex-none">
              <Select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort links"
                className="h-10 text-xs sm:text-sm bg-background border-border"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="most_submitted">Most Submissions</option>
                <option value="most_applicants">Most Applicants</option>
                <option value="title_az">Title (A-Z)</option>
              </Select>
            </div>

            {isFilterActive && (
              <Button
                variant="ghost"
                size="md"
                onClick={handleResetFilters}
                className="h-10 px-3 text-xs sm:text-sm font-semibold text-muted-foreground hover:text-foreground"
              >
                Reset
              </Button>
            )}

            <Button
              variant="secondary"
              icon={<RefreshCw className={`h-3.5 w-3.5 shrink-0 ${isLoading ? 'animate-spin' : ''}`} />}
              onClick={() => fetchLinks()}
              disabled={isLoading}
              title="Refresh link directory"
              className="h-10 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold gap-2 border border-border bg-background hover:bg-muted text-foreground transition-all duration-200 shrink-0 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 active:translate-y-0"
            >
              Refresh
            </Button>
          </div>
        </div>
      </Card>

      {/* SUCCESS NOTIFICATION */}
      {successMessage && (
        <div className="p-3 sm:py-2.5 sm:px-4 rounded-xl bg-emerald-50/90 border border-emerald-200/90 text-emerald-800 text-xs sm:text-sm flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="break-words font-medium">{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-600 hover:text-emerald-800 text-xs font-semibold px-2 py-1 rounded-md hover:bg-emerald-100/50 transition-colors shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4. ERROR STATE */}
      {error && links.length > 0 && (
        <div className="p-3 sm:py-2.5 sm:px-4 rounded-xl bg-rose-50/90 border border-rose-200/90 text-rose-800 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span className="break-words font-medium">{error}</span>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchLinks()}
            className="h-8 px-3 rounded-lg text-xs font-semibold text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 shrink-0"
          >
            Retry
          </Button>
        </div>
      )}

      {/* 5. APPLICATION LINKS TABLE */}
      {isLoading && links.length === 0 ? (
        <Card className="p-0 overflow-hidden border border-border/80 bg-card shadow-xs rounded-2xl">
          <div className="py-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonRow key={i} columns={6} />
            ))}
          </div>
        </Card>
      ) : error && links.length === 0 ? (
        <Card className="py-7 sm:py-8 px-6 sm:px-8 border border-rose-200/80 bg-gradient-to-b from-rose-50/50 via-white to-white shadow-xs rounded-2xl flex flex-col items-center justify-center text-center">
          <div className="h-12 w-12 rounded-2xl bg-rose-100/80 border border-rose-200 flex items-center justify-center mb-3 text-rose-600 shadow-2xs">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h3 className="font-heading font-extrabold text-foreground text-base sm:text-lg mb-1.5 tracking-tight">
            Failed to Load Application Links
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-lg mb-4 leading-relaxed bg-rose-50/70 border border-rose-200/60 rounded-xl px-4 py-2.5">
            {error}
          </p>
          <Button
            variant="primary"
            icon={<RefreshCw className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />}
            onClick={() => fetchLinks()}
            className="dashboard-btn-retry px-6 sm:px-7 py-2.5 sm:py-3 min-h-[42px] sm:min-h-[44px] text-xs sm:text-sm font-semibold gap-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white shadow-md shadow-blue-600/25 hover:shadow-lg hover:shadow-blue-600/35 border border-blue-400/25 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200 ease-out whitespace-nowrap justify-center"
          >
            Retry Connection
          </Button>
        </Card>
      ) : filteredAndSortedLinks.length === 0 ? (
        <Card className="py-7 sm:py-8 px-5 sm:px-8 border border-border/80 bg-card shadow-xs rounded-2xl flex flex-col items-center justify-center text-center">
          <EmptyState
            className="p-0 border-0 bg-transparent shadow-none"
            icon={<Link2 className="h-6 w-6 text-primary" />}
            title={isFilterActive ? 'No links match your filters' : 'No application links created yet'}
            description={
              isFilterActive
                ? 'Try adjusting your search criteria or resetting the filters.'
                : 'Create your first application link to generate a shareable candidate URL and printable QR code.'
            }
            action={
              isFilterActive ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-9 px-4 rounded-xl text-xs font-semibold"
                >
                  Clear Filters
                </Button>
              ) : (
                <Button
                  variant="primary"
                  icon={<Plus className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />}
                  onClick={() => {
                    setCreatedLink(null);
                    setCreateError(null);
                    setNewTitle('');
                    setModalStep('details');
                    setStepHistory([]);
                    setIsCreateOpen(true);
                  }}
                  className="dashboard-btn-new-link px-6 sm:px-7 py-2.5 sm:py-3 min-h-[44px] sm:min-h-[46px] text-xs sm:text-sm font-bold gap-2.5 rounded-xl shadow-md shadow-blue-600/25 hover:shadow-lg hover:shadow-blue-600/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200 ease-out whitespace-nowrap justify-center"
                >
                  Create Application Link
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <Card className="p-0 overflow-hidden border border-border/80 bg-card shadow-xs rounded-2xl">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 border-b border-border/80">
                  <TableHead className="w-[36%] min-w-[180px] py-3.5 pl-6 pr-4 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-left">Campaign Title</TableHead>
                  <TableHead className="w-[8%] min-w-[65px] py-3.5 px-2 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-center">Applicants</TableHead>
                  <TableHead className="w-[8%] min-w-[65px] py-3.5 px-2 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-center">Submitted</TableHead>
                  <TableHead className="w-[11%] min-w-[90px] py-3.5 px-2 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-center">STATUS</TableHead>
                  <TableHead className="w-[11%] min-w-[90px] py-3.5 px-2 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-center">Created</TableHead>
                  <TableHead className="w-[26%] min-w-[270px] py-3.5 px-3 font-bold text-muted-foreground uppercase text-[11px] tracking-wider text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedLinks.map((item) => {
                  return (
                    <TableRow key={item.id} className="hover:bg-muted/40 transition-colors border-b border-border/60">
                      {/* Campaign / Link Title */}
                      <TableCell className="pl-6 pr-4 py-3.5 text-left">
                        <div className="space-y-0.5">
                          <div className="font-semibold text-foreground truncate max-w-sm sm:max-w-md lg:max-w-xl text-xs sm:text-sm">
                            {item.title || `Application Link #${item.id}`}
                          </div>
                          <div className="font-mono text-[11px] text-muted-foreground truncate max-w-xs sm:max-w-sm">
                            Token: {item.token}
                          </div>
                        </div>
                      </TableCell>

                      {/* Applicants Count */}
                      <TableCell className="text-center font-bold font-mono-data text-foreground tabular-nums py-3.5 px-2 text-xs sm:text-sm">
                        {item.total_applicants || 0}
                      </TableCell>

                      {/* Submitted Count */}
                      <TableCell className="text-center font-bold font-mono-data text-emerald-700 tabular-nums py-3.5 px-2 text-xs sm:text-sm">
                        {item.total_submissions || 0}
                      </TableCell>

                      {/* Status Column */}
                      <TableCell className="text-center py-3.5 px-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setStatusModalCampaign(item)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all duration-150 cursor-pointer ${
                            (item.status || '').toUpperCase() === 'ACTIVE'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300'
                              : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 hover:border-rose-300'
                          }`}
                          title={`Click to mark as ${(item.status || '').toUpperCase() === 'ACTIVE' ? 'Inactive' : 'Active'}`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              (item.status || '').toUpperCase() === 'ACTIVE'
                                ? 'bg-emerald-500 animate-pulse'
                                : 'bg-rose-500'
                            }`}
                          />
                          <span>{(item.status || 'ACTIVE').toUpperCase() === 'ACTIVE' ? 'Active' : 'Inactive'}</span>
                        </button>
                      </TableCell>

                      {/* Created Date */}
                      <TableCell className="text-center text-muted-foreground whitespace-nowrap text-xs py-3.5 px-2">
                        {item.created_at
                          ? new Date(item.created_at).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })
                          : '—'}
                      </TableCell>

                      {/* Action Column (Centered) */}
                      <TableCell className="text-center py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          {/* Primary View Action */}
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={<Eye className="h-3.5 w-3.5" />}
                            onClick={() => navigate(`/links/${item.id}`)}
                            className="h-8 px-3 rounded-lg text-xs font-semibold gap-1.5 border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 shadow-2xs hover:shadow-xs transition-all duration-200"
                          >
                            View
                          </Button>

                          {/* Delete Action */}
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={<Trash2 className="h-3.5 w-3.5 text-rose-600 group-hover:text-rose-700" />}
                            onClick={() => handleDeleteClick(item)}
                            title="Delete Application Link"
                            className="h-8 px-3 rounded-lg text-xs font-semibold gap-1.5 border border-rose-200/90 bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 shadow-2xs hover:shadow-xs transition-all duration-200 group shrink-0"
                          >
                            Delete
                          </Button>

                          {/* Quick QR Action */}
                          <Button
                            variant="icon-only"
                            size="sm"
                            title="View QR Code"
                            onClick={() => {
                              setCopiedModalUrl(false);
                              setQrModalLink(item);
                            }}
                            className="h-8 w-8 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-indigo-600 shadow-2xs hover:shadow-xs transition-all duration-200 flex items-center justify-center shrink-0"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                          </Button>

                          {/* Quick Share Action */}
                          <Button
                            variant="icon-only"
                            size="sm"
                            title="Share on WhatsApp or Email"
                            onClick={() => handleOpenShare(item)}
                            className="h-8 w-8 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-emerald-600 shadow-2xs hover:shadow-xs transition-all duration-200 flex items-center justify-center shrink-0"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <div className="px-5 py-3 sm:px-6 border-t border-border/70 bg-muted/20 rounded-b-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Showing {filteredAndSortedLinks.length} of {metrics.totalCampaigns} recruitment links
            </span>
            <span className="font-medium text-foreground">
              {metrics.activeCampaigns} active campaigns accepting submissions
            </span>
          </div>
        </Card>
      )}

      {/* 6. CREATE APPLICATION LINK MODAL */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => {
          if (!isCreatingLink && !isCreatingQR) {
            setIsCreateOpen(false);
            setCreateError(null);
          }
        }}
        title={
          modalStep === 'qr'
            ? 'Campaign QR Code Generated'
            : modalStep === 'link'
            ? 'Application Link Created'
            : 'Create Application Link'
        }
        description={
          modalStep === 'qr'
            ? 'Your smartphone QR code is ready for distribution and physical print materials.'
            : modalStep === 'link'
            ? 'Your secure candidate onboarding URL has been generated.'
            : 'Generate a dedicated intake URL or QR code for a recruitment drive or candidate.'
        }
        maxWidth="lg"
      >
        {modalStep === 'details' ? (
          <div className="space-y-4">
            <div>
              <label htmlFor="create-link-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Campaign Title / Drive Purpose <span className="text-rose-500 font-bold">*</span>
              </label>
              <Input
                id="create-link-title"
                value={newTitle}
                onChange={(e) => {
                  setNewTitle(e.target.value);
                  if (createError) setCreateError(null);
                }}
                placeholder="e.g. Delhi Branch Security Drive, Warehouse Walk-in..."
                disabled={isCreatingLink || isCreatingQR}
                autoFocus
                className={`h-10 text-xs sm:text-sm w-full ${createError ? 'border-rose-400 focus:border-rose-500' : ''}`}
              />
            </div>

            {createError && (
              <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{createError}</span>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-4 mt-2 border-t border-slate-200/80">
              <Button
                variant="secondary"
                size="lg"
                type="button"
                onClick={() => {
                  setIsCreateOpen(false);
                  setCreateError(null);
                }}
                disabled={isCreatingLink || isCreatingQR}
                className="h-auto min-h-[42px] sm:min-h-[44px] px-5 sm:px-6 py-2.5 rounded-xl border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-sm font-semibold transition-all duration-200 shadow-2xs hover:shadow-xs active:translate-y-0"
              >
                Cancel
              </Button>
              <div className="flex items-center gap-2.5">
                <Button
                  variant="secondary"
                  size="lg"
                  type="button"
                  onClick={() => handleCreate('link')}
                  isLoading={isCreatingLink}
                  disabled={isCreatingLink || isCreatingQR}
                  icon={<Link2 className="h-4 w-4 shrink-0 text-blue-600" />}
                  className="h-auto min-h-[42px] sm:min-h-[44px] px-5 sm:px-6 py-2.5 rounded-xl text-sm font-semibold gap-2 border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 shadow-xs hover:shadow-sm active:translate-y-0 transition-all duration-200 whitespace-nowrap justify-center"
                >
                  Create Link
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  type="button"
                  onClick={() => handleCreate('qr')}
                  isLoading={isCreatingQR}
                  disabled={isCreatingLink || isCreatingQR}
                  icon={<QrCode className="h-4 w-4 shrink-0" />}
                  className="h-auto min-h-[42px] sm:min-h-[44px] px-5 sm:px-6 py-2.5 rounded-xl text-sm font-semibold gap-2 shadow-md shadow-blue-600/25 hover:shadow-lg hover:shadow-blue-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 whitespace-nowrap justify-center"
                >
                  Create QR
                </Button>
              </div>
            </div>
          </div>
        ) : createdLink ? (
          /* Post-creation immediate distribution card */
          <div className="space-y-4 pt-1">
            {createMode === 'qr' ? (
              /* QR Code Primary View */
              <div className="flex flex-col items-center justify-center p-5 bg-slate-50/80 border border-slate-200 rounded-xl space-y-3">
                <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <QRCodeSVG
                    id={`created-qr-${createdLink.id}`}
                    value={getFullLinkUrl(createdLink.token)}
                    size={200}
                    level="M"
                    includeMargin={true}
                    bgColor="#ffffff"
                    fgColor="#000000"
                  />
                </div>
                <div className="text-center space-y-0.5">
                  <div className="text-xs font-bold text-slate-900">
                    {createdLink.title || `Application Link #${createdLink.id}`}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    Token: {createdLink.token}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Scan with any smartphone camera to open candidate onboarding
                  </p>
                </div>

                <div className="w-full max-w-md pt-1">
                  <div className="flex items-center gap-1.5 p-1.5 bg-white border border-slate-300 rounded-md">
                    <input
                      type="text"
                      readOnly
                      value={getFullLinkUrl(createdLink.token)}
                      className="w-full bg-transparent font-mono text-[11px] text-slate-800 outline-hidden select-all px-1.5"
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      icon={copiedModalUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      onClick={() => {
                        navigator.clipboard.writeText(getFullLinkUrl(createdLink.token));
                        setCopiedModalUrl(true);
                        setTimeout(() => setCopiedModalUrl(false), 2000);
                      }}
                    >
                      {copiedModalUrl ? 'Copied' : 'Copy Link'}
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-center pt-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Link2 className="h-3.5 w-3.5 text-blue-600" />}
                    onClick={() => goToStep('link')}
                  >
                    View Direct Link
                  </Button>
                </div>
              </div>
            ) : (
              /* Link Primary View */
              <div className="space-y-4 p-5 rounded-xl border border-blue-200/80 bg-blue-50/40">
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {createdLink.title || `Application Link #${createdLink.id}`}
                  </div>
                  <div className="font-mono text-xs text-slate-500 mt-0.5">
                    Token: {createdLink.token}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Candidate Application Link:
                  </label>
                  <div className="flex items-center gap-2 p-1.5 bg-white border border-slate-300 rounded-xl shadow-2xs">
                    <input
                      type="text"
                      readOnly
                      value={getFullLinkUrl(createdLink.token)}
                      className="w-full bg-transparent px-2 font-mono text-xs text-slate-800 outline-hidden select-all"
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      icon={copiedModalUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      onClick={() => {
                        navigator.clipboard.writeText(getFullLinkUrl(createdLink.token));
                        setCopiedModalUrl(true);
                        setTimeout(() => setCopiedModalUrl(false), 2000);
                      }}
                    >
                      {copiedModalUrl ? 'Copied' : 'Copy Link'}
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<QrCode className="h-3.5 w-3.5 text-indigo-600" />}
                    onClick={() => goToStep('qr')}
                  >
                    View QR Code
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<MessageSquare className="h-3.5 w-3.5 text-emerald-600" />}
                    onClick={() => {
                      setIsCreateOpen(false);
                      handleOpenShare(createdLink, 'whatsapp');
                    }}
                  >
                    WhatsApp
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Mail className="h-3.5 w-3.5 text-blue-600" />}
                    onClick={() => {
                      setIsCreateOpen(false);
                      handleOpenShare(createdLink, 'email');
                    }}
                  >
                    Email
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<ExternalLink className="h-3.5 w-3.5" />}
                    onClick={() => window.open(getFullLinkUrl(createdLink.token), '_blank')}
                  >
                    Open Tab
                  </Button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-3 mt-2 border-t border-slate-200/80">
              <Button
                variant="secondary"
                size="md"
                className="min-h-[42px] min-w-[110px] px-5 py-2.5 rounded-xl border border-slate-300 hover:border-slate-400 font-semibold text-slate-700 hover:text-slate-900 shadow-2xs text-xs sm:text-sm"
                onClick={handleBack}
              >
                Back
              </Button>
              <Button
                variant="primary"
                size="md"
                icon={<Plus className="h-4 w-4" />}
                className="min-h-[42px] min-w-[120px] px-6 py-2.5 rounded-xl font-semibold text-white shadow-md shadow-blue-600/25 hover:shadow-lg hover:shadow-blue-600/35 text-xs sm:text-sm gap-2"
                onClick={handleResetForNewCreation}
              >
                Create
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* 7. QUICK QR MODAL */}
      {qrModalLink && (
        <Modal
          isOpen={Boolean(qrModalLink)}
          onClose={() => setQrModalLink(null)}
          title={qrModalLink.title || `Application Link #${qrModalLink.id}`}
          description="Scan directly using any mobile phone camera or download the print vector asset."
          maxWidth="md"
        >
          <div className="space-y-4 pt-1">
            <div className="flex flex-col items-center justify-center p-6 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="p-4 bg-white rounded-md border border-slate-200 shadow-2xs">
                <QRCodeSVG
                  id={`modal-qr-${qrModalLink.id}`}
                  value={getFullLinkUrl(qrModalLink.token)}
                  size={220}
                  level="M"
                  includeMargin={true}
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              </div>
              <p className="mt-3 text-xs font-semibold text-slate-800 text-center">
                Mobile QR Scanner Target
              </p>
              <span className="font-mono text-[10px] text-slate-500 mt-0.5">
                Token: {qrModalLink.token}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shareable Candidate URL:
              </label>
              <div className="flex items-center gap-1.5 p-2 bg-slate-50 border border-slate-300 rounded-md">
                <input
                  type="text"
                  readOnly
                  value={getFullLinkUrl(qrModalLink.token)}
                  className="w-full bg-transparent font-mono text-xs text-slate-800 outline-hidden select-all"
                />
                <Button
                  variant="primary"
                  size="sm"
                  icon={copiedModalUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  onClick={() => {
                    navigator.clipboard.writeText(getFullLinkUrl(qrModalLink.token));
                    setCopiedModalUrl(true);
                    setTimeout(() => setCopiedModalUrl(false), 2000);
                  }}
                >
                  {copiedModalUrl ? 'Copied' : 'Copy'}
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <Button
                variant="secondary"
                size="sm"
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => handleDownloadSVG(qrModalLink)}
              >
                Download SVG
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<Eye className="h-3.5 w-3.5" />}
                onClick={() => navigate(`/links/${qrModalLink.id}`)}
              >
                Drive Command Center
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* 8. SHARE MODAL (WhatsApp & Email Templates) */}
      <ShareModal
        isOpen={shareConfig.isOpen}
        onClose={() => setShareConfig((prev) => ({ ...prev, isOpen: false }))}
        title={shareConfig.title}
        url={shareConfig.url}
        initialMode={shareConfig.mode}
      />

      {/* 9. DELETE APPLICATION LINK CONFIRMATION MODAL */}
      <Modal
        isOpen={Boolean(deleteTargetLink)}
        onClose={() => {
          if (!isDeleting) {
            setDeleteTargetLink(null);
            setDeleteError(null);
          }
        }}
        title="Delete Application Link?"
        description="Are you sure you want to delete this application link? This action cannot be undone."
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              variant="secondary"
              onClick={() => {
                setDeleteTargetLink(null);
                setDeleteError(null);
              }}
              disabled={isDeleting}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-2xs transition-all duration-200"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmDelete}
              isLoading={isDeleting}
              disabled={isDeleting}
              icon={<Trash2 className="h-3.5 w-3.5" />}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-all duration-200 border-0"
            >
              Yes, Delete
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {deleteTargetLink && (
            <div className="p-3.5 rounded-xl border border-slate-200/90 bg-slate-50/70 text-slate-700 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 truncate">
                  {deleteTargetLink.title || `Application Link #${deleteTargetLink.id}`}
                </span>
                <span className="font-mono text-[11px] text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200 shrink-0">
                  ID: #{deleteTargetLink.id}
                </span>
              </div>
              <div className="font-mono text-[11px] text-slate-500 truncate">
                Token: {deleteTargetLink.token}
              </div>
              <div className="flex items-center gap-4 pt-1 text-[11px] text-slate-600">
                <span>Applicants: <strong className="font-mono text-slate-800">{deleteTargetLink.total_applicants || 0}</strong></span>
                <span>Submitted: <strong className="font-mono text-slate-800">{deleteTargetLink.total_submissions || 0}</strong></span>
              </div>
            </div>
          )}

          {deleteError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{deleteError}</div>
            </div>
          )}
        </div>
      </Modal>

      {/* 10. CAMPAIGN STATUS CONFIRMATION MODAL */}
      <Modal
        isOpen={Boolean(statusModalCampaign)}
        onClose={() => {
          if (!isUpdatingStatus) {
            setStatusModalCampaign(null);
          }
        }}
        title={`Set Campaign to ${(statusModalCampaign?.status || '').toUpperCase() === 'ACTIVE' ? 'Inactive' : 'Active'}?`}
        description={
          (statusModalCampaign?.status || '').toUpperCase() === 'ACTIVE'
            ? 'When set to Inactive, candidates cannot open the registration link or submit forms. Existing candidate records will not be deleted.'
            : 'When set to Active, candidates will be able to access the link, scan QR codes, and submit candidate forms.'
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

export default ApplicationLinksPage;
