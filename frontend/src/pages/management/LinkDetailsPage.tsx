import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  Check,
  Mail,
  Printer,
  RefreshCw,
  CheckCircle2,
  Users,
  AlertCircle,
  Eye,
  ChevronRight,
  QrCode,
  FileCheck2,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { applicationService } from '@/services/applicationService';
import type { ApplicationLinkItem, CandidateSubmissionSummary } from '@/types';
import { getFullLinkUrl, usePublicBaseUrl } from '@/utils/urlHelper';
import {
  Button,
  SearchInput,
  Select,
  StatusBadge,
  MetricCard,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  EmptyState,
  SkeletonRow,
  Modal,
} from '@/components/ui';
import { ShareModal } from '@/components/ShareModal';

type StatusFilter = 'all' | 'submitted';

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
  </svg>
);

const formatJobRole = (role: string): string => {
  if (!role) return '';
  return role
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

const formatLanguage = (code: string | null | undefined): string => {
  if (!code) return '—';
  const map: Record<string, string> = {
    en: 'English (EN)',
    hi: 'Hindi (हिंदी)',
    ta: 'Tamil (தமிழ்)',
    te: 'Telugu (తెలుగు)',
    bn: 'Bengali (বাংলা)',
    mr: 'Marathi (मराठी)',
    gu: 'Gujarati (ગુજરાતી)',
    kn: 'Kannada (ಕನ್ನಡ)',
  };
  return map[code.toLowerCase()] || code.toUpperCase();
};

const getInitials = (name: string | null | undefined): string => {
  if (!name || !name.trim()) return '—';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const LinkDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const linkId = Number(id);

  // Core Data State
  const [link, setLink] = useState<ApplicationLinkItem | null>(null);
  const [submissions, setSubmissions] = useState<CandidateSubmissionSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isNotFound, setIsNotFound] = useState(false);

  // Search & Filter State for candidate roster
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedRole, setSelectedRole] = useState<string>('all');

  // Copy URL state
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Candidate Registration QR Modal State
  const [candidateQrModal, setCandidateQrModal] = useState<CandidateSubmissionSummary | null>(null);
  const [candidateQrCopied, setCandidateQrCopied] = useState(false);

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

  // Fetch Link & Submissions
  const fetchLinkData = useCallback(async () => {
    if (!linkId || isNaN(linkId)) {
      setIsNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setIsNotFound(false);

    try {
      const data = await applicationService.getLinkSubmissions(linkId);
      setLink(data.link);
      setSubmissions(data.submissions || []);
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setIsNotFound(true);
      } else {
        setError(
          err?.response?.data?.detail ||
            err?.message ||
            'Failed to load campaign data. Please check connection and try again.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [linkId]);

  useEffect(() => {
    fetchLinkData();
  }, [fetchLinkData]);

  // Canonical Public Link URL (reactively synced with host LAN IP)
  const publicBaseUrl = usePublicBaseUrl();
  const canonicalUrl = useMemo(() => {
    return link ? `${publicBaseUrl}/apply/${link.token}` : '';
  }, [link, publicBaseUrl]);

  // Copy Link Handler
  const handleCopy = () => {
    if (!canonicalUrl) return;
    navigator.clipboard.writeText(canonicalUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  // Open Share Modal
  const handleOpenShare = (mode: 'whatsapp' | 'email') => {
    if (!link) return;
    setShareConfig({
      isOpen: true,
      title: link.title || `Application Link #${link.id}`,
      url: canonicalUrl,
      mode,
    });
  };

  // Print QR Sheet
  const handlePrintQR = () => {
    window.print();
  };

  // Distinct roles in current submissions for filter
  const availableRoles = useMemo(() => {
    const rolesSet = new Set<string>();
    submissions.forEach((s) => {
      s.job_roles?.forEach((r) => rolesSet.add(r));
    });
    return Array.from(rolesSet);
  }, [submissions]);

  // Filtered submissions
  const filteredSubmissions = useMemo(() => {
    return submissions.filter((s) => {
      // Search matches name, mobile, reference
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = s.full_name?.toLowerCase().includes(q);
        const matchesMobile = s.mobile_number?.toLowerCase().includes(q);
        const matchesRef = s.reference_number?.toLowerCase().includes(q);
        if (!matchesName && !matchesMobile && !matchesRef) return false;
      }

      // Status filter
      if (statusFilter !== 'all') {
        if (s.status.toLowerCase() !== statusFilter) return false;
      }

      // Role filter
      if (selectedRole !== 'all') {
        if (!s.job_roles?.includes(selectedRole)) return false;
      }

      return true;
    });
  }, [submissions, searchQuery, statusFilter, selectedRole]);

  // Reset filters
  const handleResetRosterFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSelectedRole('all');
  };

  const isRosterFilterActive =
    Boolean(searchQuery.trim()) || statusFilter !== 'all' || selectedRole !== 'all';

  if (isNotFound) {
    return (
      <div className="w-full max-w-[1600px] mx-auto px-6 py-12">
        <EmptyState
          title="Application Link Not Found"
          description="The requested recruitment campaign link does not exist or may have been deleted."
          action={
            <Button variant="primary" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate('/links')}>
              Back to Application Links
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* 1. BREADCRUMBS & TOP NAVIGATION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <Button
            variant="secondary"
            size="sm"
            icon={<ArrowLeft className="h-3.5 w-3.5" />}
            onClick={() => navigate('/links')}
          >
            Back to Links
          </Button>

          <nav aria-label="Breadcrumb" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100/80 border border-slate-200 text-xs w-fit">
            <Link to="/" className="text-slate-500 hover:text-indigo-600 transition-colors font-medium">
              Operations
            </Link>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <Link to="/links" className="text-slate-500 hover:text-indigo-600 transition-colors font-medium">
              Application Links
            </Link>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <span className="font-semibold text-slate-900 truncate max-w-xs">
              {link?.title || `Drive #${linkId}`}
            </span>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={() => fetchLinkData()}
            disabled={isLoading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* 2. PAGE HEADER */}
      {link && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-heading font-extrabold text-slate-900 tracking-tight">
                {link.title || `Application Link #${link.id}`}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
              <span>Campaign ID: #{link.id}</span>
              <span>•</span>
              <span>
                Created:{' '}
                {link.created_at
                  ? new Date(link.created_at).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })
                  : '—'}
              </span>
              <span>•</span>
              <span className="font-mono text-[11px] text-slate-600 bg-slate-100/90 px-2 py-0.5 rounded-md border border-slate-200/80">
                Token: {link.token.slice(0, 16)}...
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ERROR BANNER */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50/80 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span className="font-medium">{error}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={() => fetchLinkData()}>
            Retry
          </Button>
        </div>
      )}

      {/* 3. PERFORMANCE STRIP (Area Manager .kpi-card system) */}
      {link && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <MetricCard
            variant="blue"
            label="Total Applicants"
            value={link.total_applicants || 0}
            icon={<Users className="h-4 w-4" />}
            subtext="Sessions initiated through this link"
          />
          <MetricCard
            variant="green"
            label="Completed Submissions"
            value={link.total_submissions || 0}
            icon={<CheckCircle2 className="h-4 w-4" />}
            subtext="Submitted onboarding applications"
          />
          <MetricCard
            variant="purple"
            label="Verified Complete"
            value={link.total_submissions || 0}
            icon={<FileCheck2 className="h-4 w-4" />}
            subtext="100% complete dossiers verified"
          />
        </div>
      )}

      {/* 4. SHARE & QR CODE WORKSPACE (2-COLUMN BALANCED SECTION) */}
      {link && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: QR Code */}
          <Card className="lg:col-span-5 flex flex-col">
            <CardHeader>
              <CardTitle>QR Code</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center py-6 text-center space-y-4 flex-1">
              <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-subtle ring-4 ring-indigo-50/50">
                <QRCodeSVG
                  id={`drive-command-qr-${link.id}`}
                  value={canonicalUrl}
                  size={200}
                  level="M"
                  includeMargin={true}
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Printer className="h-3.5 w-3.5 text-slate-600" />}
                  onClick={handlePrintQR}
                >
                  Print
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Right Column: Application Link */}
          <Card className="lg:col-span-7 flex flex-col">
            <CardHeader>
              <CardTitle>Application Link</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 flex-1 flex flex-col justify-center py-6">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Public Candidate Onboarding URL:
                </label>
                <div className="flex items-center gap-2 p-1.5 bg-slate-50/90 border border-slate-200/90 rounded-xl focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
                  <input
                    type="text"
                    readOnly
                    value={canonicalUrl}
                    className="w-full bg-transparent px-2 font-mono text-xs text-slate-800 outline-hidden select-all"
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    icon={copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    onClick={handleCopy}
                  >
                    {copiedUrl ? 'Copied' : 'Copy Link'}
                  </Button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2.5">
                  Share
                </label>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenShare('whatsapp')}
                    className="inline-flex items-center justify-center gap-2.5 px-5 sm:px-6 py-3 min-h-[46px] rounded-[10px] border border-emerald-200/90 bg-emerald-50/70 hover:bg-emerald-100/80 hover:border-emerald-300 text-emerald-800 hover:text-emerald-900 text-xs sm:text-sm font-semibold shadow-2xs hover:shadow-xs hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200 cursor-pointer whitespace-nowrap"
                  >
                    <WhatsAppIcon className="h-5 w-5 text-[#25D366] shrink-0" />
                    <span>Share via WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenShare('email')}
                    className="inline-flex items-center justify-center gap-2.5 px-5 sm:px-6 py-3 min-h-[46px] rounded-[10px] border border-blue-200/90 bg-blue-50/70 hover:bg-blue-100/80 hover:border-blue-300 text-blue-800 hover:text-blue-900 text-xs sm:text-sm font-semibold shadow-2xs hover:shadow-xs hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200 cursor-pointer whitespace-nowrap"
                  >
                    <Mail className="h-5 w-5 text-blue-600 shrink-0" />
                    <span>Share via Email</span>
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 5. CANDIDATE REGISTERED SECTION */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900 tracking-tight">
              Candidate Registered
            </h2>
            <p className="text-xs text-slate-500">
              Candidates who registered and submitted applications specifically through this drive link.
            </p>
          </div>
          <div className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-900">{filteredSubmissions.length}</span> of{' '}
            <span className="font-semibold text-slate-900">{submissions.length}</span> applicants
          </div>
        </div>

        {/* Candidate Roster Filters Toolbar */}
        <Card className="p-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="w-full sm:w-72">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search candidate name, mobile, ref..."
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-32">
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                  aria-label="Filter roster by status"
                >
                  <option value="all">All Status</option>
                  <option value="submitted">Submitted</option>
                </Select>
              </div>

              {availableRoles.length > 0 && (
                <div className="w-40">
                  <Select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    aria-label="Filter roster by role"
                  >
                    <option value="all">All Applied Roles</option>
                    {availableRoles.map((role) => (
                      <option key={role} value={role}>
                        {formatJobRole(role)}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              {isRosterFilterActive && (
                <Button variant="ghost" size="sm" onClick={handleResetRosterFilters}>
                  Clear
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Candidate Roster Table */}
        {isLoading ? (
          <Card className="p-0 overflow-hidden">
            <div className="py-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonRow key={i} columns={8} />
              ))}
            </div>
          </Card>
        ) : filteredSubmissions.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title={
              submissions.length === 0
                ? 'No candidates have applied yet'
                : 'No candidates match your filters'
            }
            description={
              submissions.length === 0
                ? 'Share the candidate link or QR code above. Incoming submissions will appear here automatically.'
                : 'Try adjusting your search query or status filter.'
            }
            action={
              isRosterFilterActive ? (
                <Button variant="secondary" size="sm" onClick={handleResetRosterFilters}>
                  Clear Filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[25%]">Candidate</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Current Step</TableHead>
                <TableHead>Language</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Target Roles</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="text-right pr-4">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSubmissions.map((candidate) => (
                <TableRow key={candidate.id}>
                  {/* Candidate Name & Reference */}
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-800 text-white font-bold text-xs flex items-center justify-center shadow-xs shrink-0 select-none">
                        {getInitials(candidate.full_name)}
                      </div>
                      <div className="space-y-0.5">
                        <div className={`font-semibold leading-tight ${candidate.full_name ? 'text-slate-900' : 'text-slate-500 italic font-medium'}`}>
                          {candidate.full_name || 'Name Not Provided'}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-mono text-slate-600">
                            {candidate.reference_number || `APP-#${candidate.id}`}
                          </span>
                          {candidate.mobile_number && (
                            <span>• {candidate.mobile_number}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  {/* Status Badge */}
                  <TableCell>
                    <StatusBadge status={candidate.status} />
                  </TableCell>

                  {/* Current Step */}
                  <TableCell className="text-slate-600 font-medium text-xs">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Completed (4/4)
                    </span>
                  </TableCell>

                  {/* Language */}
                  <TableCell className="text-slate-600 whitespace-nowrap text-xs">
                    {formatLanguage(candidate.selected_language)}
                  </TableCell>

                  {/* Location */}
                  <TableCell className="text-slate-600 whitespace-nowrap text-xs">
                    {candidate.city ? `${candidate.city}${candidate.state ? `, ${candidate.state}` : ''}` : '—'}
                  </TableCell>

                  {/* Job Roles */}
                  <TableCell>
                    {candidate.job_roles && candidate.job_roles.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {candidate.job_roles.map((r) => (
                          <span
                            key={r}
                            className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50/80 text-indigo-700 border border-indigo-200/60"
                          >
                            {formatJobRole(r)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </TableCell>

                  {/* Submitted Date */}
                  <TableCell className="text-slate-500 whitespace-nowrap text-xs">
                    {candidate.submitted_at
                      ? new Date(candidate.submitted_at).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })
                      : '—'}
                  </TableCell>

                  {/* Action */}
                  <TableCell className="text-right pr-4 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5 justify-end">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<QrCode className="h-3.5 w-3.5 text-indigo-600" />}
                        onClick={() => setCandidateQrModal(candidate)}
                        title="Candidate Registration QR"
                      >
                        QR
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<Eye className="h-3.5 w-3.5 text-indigo-600" />}
                        onClick={() => navigate(`/candidates/${candidate.id}`)}
                      >
                        View
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* CANDIDATE REGISTRATION QR MODAL */}
      {candidateQrModal && (
        <Modal
          isOpen={Boolean(candidateQrModal)}
          onClose={() => setCandidateQrModal(null)}
          title={`Candidate Registration QR - ${candidateQrModal.full_name || 'Name Not Provided'}`}
          description={`Unique registration QR code for candidate reference ${candidateQrModal.reference_number || 'APP-#' + candidateQrModal.id}.`}
          maxWidth="sm"
        >
          <div className="space-y-4 pt-1">
            <div className="flex flex-col items-center justify-center p-6 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                <QRCodeSVG
                  id={`cand-roster-qr-${candidateQrModal.id}`}
                  value={getFullLinkUrl(candidateQrModal.registration_token || String(candidateQrModal.id))}
                  size={200}
                  level="M"
                  includeMargin={true}
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              </div>
              <div className="text-center space-y-0.5">
                <div className={`text-xs font-bold ${candidateQrModal.full_name ? 'text-slate-900' : 'text-slate-500 italic font-medium'}`}>
                  {candidateQrModal.full_name || 'Name Not Provided'}
                </div>
                <div className="font-mono text-[11px] text-slate-600">
                  {candidateQrModal.reference_number || `APP-#${candidateQrModal.id}`} • ID #{candidateQrModal.id}
                </div>
                <p className="text-[11px] text-slate-500">
                  Unique scanner target for this candidate only
                </p>
              </div>

              <div className="w-full pt-1">
                <div className="flex items-center gap-1.5 p-1.5 bg-white border border-slate-300 rounded-lg text-xs">
                  <input
                    type="text"
                    readOnly
                    value={getFullLinkUrl(candidateQrModal.registration_token || String(candidateQrModal.id))}
                    className="w-full bg-transparent font-mono text-[11px] text-slate-800 outline-hidden px-1 select-all"
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    icon={candidateQrCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    onClick={() => {
                      const u = getFullLinkUrl(candidateQrModal.registration_token || String(candidateQrModal.id));
                      navigator.clipboard.writeText(u);
                      setCandidateQrCopied(true);
                      setTimeout(() => setCandidateQrCopied(false), 2000);
                    }}
                  >
                    {candidateQrCopied ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-slate-100">
              <Button
                variant="secondary"
                size="md"
                onClick={() => setCandidateQrModal(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* SHARE MODAL */}
      <ShareModal
        isOpen={shareConfig.isOpen}
        onClose={() => setShareConfig((prev) => ({ ...prev, isOpen: false }))}
        title={shareConfig.title}
        url={shareConfig.url}
        initialMode={shareConfig.mode}
      />
    </div>
  );
};

export default LinkDetailsPage;
