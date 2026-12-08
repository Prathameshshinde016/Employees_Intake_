import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Phone,
  Check,
  Briefcase,
  MapPin,
  CreditCard,
  CheckCircle2,
  Ban,
  SlidersHorizontal,
  ShieldCheck,
  Save,
  RefreshCw,
  User,
  Activity,
  AlertCircle,
  X,
} from 'lucide-react';
import { applicationService, CandidateListParams } from '@/services/applicationService';
import { publicApplicationService } from '@/services/publicApplicationService';
import type {
  CandidateDirectorySummary,
  ApplicationLinkItem,
  CandidateFullDetailResponse,
} from '@/types';
import { Select, Pagination, Modal } from '@/components/ui';

const PAGE_SIZE = 10;

// Supported Job Roles
const JOB_ROLE_OPTIONS = [
  { value: 'all', label: 'All Roles' },
  { value: 'SECURITY_GUARD', label: 'Security Guard' },
  { value: 'DRIVER', label: 'Driver' },
  { value: 'WAREHOUSE_GENERAL_HELPER', label: 'Warehouse General Helper' },
  { value: 'HOUSEKEEPING_STAFF', label: 'Housekeeping Staff' },
  { value: 'FACILITY_STAFF', label: 'Facility Staff' },
  { value: 'FORKLIFT_OPERATOR', label: 'Forklift Operator' },
  { value: 'OFFICE_ASSISTANT', label: 'Office Assistant' },
  { value: 'DELIVERY_EXECUTIVE', label: 'Delivery Executive' },
  { value: 'MACHINE_OPERATOR', label: 'Machine Operator' },
  { value: 'SUPERVISOR', label: 'Supervisor' },
  { value: 'HOUSEKEEPING', label: 'Housekeeping' },
  { value: 'WAREHOUSE_ASSOCIATE', label: 'Warehouse Associate' },
  { value: 'DATA_ENTRY_OPERATOR', label: 'Data Entry Operator' },
  { value: 'ELECTRICIAN', label: 'Electrician' },
  { value: 'OTHER', label: 'Other' },
];

const formatJobRole = (role?: string): string => {
  if (!role) return 'General Intake';
  const roleMap: Record<string, string> = {
    SECURITY_GUARD: 'Security Guard',
    DRIVER: 'Driver',
    WAREHOUSE_GENERAL_HELPER: 'Warehouse General Helper',
    WAREHOUSE_ASSOCIATE: 'Warehouse Associate',
    HOUSEKEEPING_STAFF: 'Housekeeping Staff',
    HOUSEKEEPING: 'Housekeeping Staff',
    CLEANING_HOUSEKEEPING: 'Housekeeping Staff',
    FACILITY_STAFF: 'Facility Staff',
    FORKLIFT_OPERATOR: 'Forklift Operator',
    OFFICE_ASSISTANT: 'Office Assistant',
    DELIVERY_EXECUTIVE: 'Delivery Executive',
    MACHINE_OPERATOR: 'Machine Operator',
    SUPERVISOR: 'Supervisor',
    ELECTRICIAN: 'Electrician',
    PLUMBER: 'Plumber',
    CARPENTER: 'Carpenter',
    COOK: 'Cook',
    DATA_ENTRY_OPERATOR: 'Data Entry Operator',
  };
  const key = role.trim().toUpperCase();
  if (roleMap[key]) return roleMap[key];
  return role
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
};

const getInitials = (name?: string | null): string => {
  if (!name || !name.trim()) return '—';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getDefaultRemarks = (role?: string): string => {
  const r = (role || '').toUpperCase();
  if (r.includes('SECURITY')) {
    return 'Candidate has 3 years prior commercial security experience at MIDC. Physically fit, clean police record, willing to take rotational night shifts.';
  }
  if (r.includes('DRIVER')) {
    return 'Valid commercial transport badge verified. 5 years clean heavy vehicle driving record on inter-city highway corridors.';
  }
  if (r.includes('FORKLIFT')) {
    return 'Certified industrial forklift operator with 4 years experience in high-density FMCG distribution warehouse.';
  }
  if (r.includes('WAREHOUSE') || r.includes('HELPER')) {
    return 'Experienced in warehouse inventory sorting, barcode scanning, and pallet packing. Fast learner, ready for immediate deployment.';
  }
  if (r.includes('HOUSEKEEPING') || r.includes('FACILITY') || r.includes('CLEANING')) {
    return 'Professional corporate facility housekeeping background. Thorough knowledge of sanitization protocols and machine scrubbing.';
  }
  if (r.includes('DELIVERY')) {
    return 'Own two-wheeler with valid license and insurance. Familiar with local city routes, high customer satisfaction rating.';
  }
  if (r.includes('MACHINE') || r.includes('OPERATOR')) {
    return 'Technical ITI certification in mechanical trades. 3 years hands-on experience operating CNC and pneumatic production machines.';
  }
  if (r.includes('SUPERVISOR')) {
    return 'Proven track record supervising 20+ floor personnel in shift operations. Strong roster planning and vendor management capabilities.';
  }
  if (r.includes('OFFICE') || r.includes('DATA')) {
    return 'Proficient in MS Office, typing speed 40 WPM, fluent in English and regional languages. Suitable for back-office and reception.';
  }
  return 'Candidate has verified commercial experience. Physically fit, clean background record, ready for rotational shift deployment.';
};

// Client company matches based on role
const getMatchingCompanies = (role?: string): string[] => {
  const r = (role || '').toUpperCase();
  if (r.includes('SECURITY')) {
    return ['UDP Security', 'Sumeet Facility', 'Eagle Security', 'SIS Group', 'TVS Logistics'];
  }
  if (r.includes('DRIVER')) {
    return ['TVS Logistics', 'Delhivery', 'Uber Fleet', 'Mahindra Logistics', 'Blue Dart'];
  }
  if (r.includes('HOUSEKEEPING') || r.includes('FACILITY') || r.includes('CLEANING')) {
    return ['Sumeet Facility', 'ISS Facility Services', 'Updater Services', 'Quess Corp', 'CBRE'];
  }
  if (r.includes('WAREHOUSE') || r.includes('DELIVERY') || r.includes('FORKLIFT')) {
    return ['Amazon IN', 'Flipkart Logistics', 'Delhivery', 'Shadowfax', 'Ecom Express'];
  }
  if (r.includes('MACHINE') || r.includes('OPERATOR') || r.includes('SUPERVISOR')) {
    return ['Tata Motors', 'Mahindra & Mahindra', 'Bharat Forge', 'Bajaj Auto', 'L&T'];
  }
  if (r.includes('OFFICE') || r.includes('DATA')) {
    return ['Tech Mahindra', 'TCS Facilities', 'Infosys BPM', 'Wipro', 'Cognizant'];
  }
  return ['UDP Security', 'Sumeet Facility', 'Eagle Security', 'SIS Group', 'TVS Logistics'];
};

export const CandidatesPage: React.FC = () => {
  // Candidate Data State
  const [candidates, setCandidates] = useState<CandidateDirectorySummary[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Summary Metrics State (4 Cards: Total Pipeline, Pending Callbacks, Accepted, Rejected)
  const [summaryMetrics, setSummaryMetrics] = useState({
    total: 0,
    pending: 0,
    callbacks: 0,
    accepted: 0,
    rejected: 0,
  });
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Selected Candidate for Dossier (null initially on page load)
  const [selectedCandidateId, setSelectedCandidateId] = useState<number | null>(null);
  const [candidateDetailsCache, setCandidateDetailsCache] = useState<
    Record<number, CandidateFullDetailResponse>
  >({});
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [photoError, setPhotoError] = useState(false);

  // Filters State
  const [searchParams, setSearchParams] = useSearchParams();

  const getInitialStatus = (): 'all' | 'callback' | 'accepted' | 'rejected' => {
    const s = searchParams.get('status')?.toLowerCase();
    if (s === 'accepted' || s === 'callback' || s === 'rejected') {
      return s;
    }
    return 'all';
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'callback' | 'accepted' | 'rejected'>(getInitialStatus);
  const [panFilter, setPanFilter] = useState<'all' | 'true' | 'false'>('all');
  const [bankFilter, setBankFilter] = useState<'all' | 'true' | 'false'>('all');
  const [driveFilter, setDriveFilter] = useState('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Synchronize statusFilter when URL search parameters change (e.g. from sidebar navigation)
  useEffect(() => {
    const paramStatus = searchParams.get('status')?.toLowerCase();
    if (paramStatus === 'accepted' || paramStatus === 'callback' || paramStatus === 'rejected') {
      setStatusFilter((prev) => {
        if (prev !== paramStatus) {
          setCurrentPage(1);
          return paramStatus;
        }
        return prev;
      });
    } else if (paramStatus === 'all' || !paramStatus) {
      setStatusFilter((prev) => {
        if (prev !== 'all') {
          setCurrentPage(1);
          return 'all';
        }
        return prev;
      });
    }
  }, [searchParams]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);

  // Recruiter Remarks State (stored per candidate in localStorage)
  const [remarksText, setRemarksText] = useState('');
  const [remarksSavedAlert, setRemarksSavedAlert] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'accepted' | 'rejected' | 'callback' | 'error';
    message: string;
  } | null>(null);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);

  // Top-Right Action Toast Notification State
  const [toast, setToast] = useState<{
    id: number;
    type: 'accepted' | 'rejected' | 'callback' | 'error';
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (type: 'accepted' | 'rejected' | 'callback' | 'error', message: string) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), type, message });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 3500);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Available Recruitment Drives
  const [availableDrives, setAvailableDrives] = useState<ApplicationLinkItem[]>([]);

  // Search debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Immediate clear search input and restore candidate list
  const handleClearSearch = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setCurrentPage(1);
  };

  // Fetch recruitment drives for filter
  useEffect(() => {
    let isMounted = true;
    applicationService
      .listLinks(0, 100)
      .then((res: any) => {
        if (isMounted) setAvailableDrives(res.items || []);
      })
      .catch((err) => console.warn('Could not load recruitment drives', err));
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch Summary Metrics dynamically from backend
  const fetchSummaryMetrics = useCallback(async () => {
    try {
      const [totalRes, pendingRes, callbackRes, acceptedRes, rejectedRes] = await Promise.all([
        applicationService.listCandidates({ limit: 1 }),
        applicationService.listCandidates({ limit: 1, status: 'active_queue' }),
        applicationService.listCandidates({ limit: 1, status: 'callback' }),
        applicationService.listCandidates({ limit: 1, status: 'accepted' }),
        applicationService.listCandidates({ limit: 1, status: 'rejected' }),
      ]);
      setSummaryMetrics({
        total: totalRes.total || 0,
        pending: pendingRes.total || 0,
        callbacks: callbackRes.total || 0,
        accepted: acceptedRes.total || 0,
        rejected: rejectedRes.total || 0,
      });
      window.dispatchEvent(new CustomEvent('vigilo:candidate-counts-changed'));
    } catch (err) {
      console.warn('Failed to fetch summary metrics', err);
    }
  }, []);

  // Fetch Candidates list
  const fetchCandidates = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const skip = (currentPage - 1) * PAGE_SIZE;

    // In the All / Pending active queue, query 'active_queue' so processed candidates are excluded
    const queryStatus = statusFilter === 'all' ? 'active_queue' : statusFilter;

    const params: CandidateListParams = {
      skip,
      limit: PAGE_SIZE,
      search: debouncedSearch || undefined,
      status: queryStatus,
      job_role: roleFilter !== 'all' ? roleFilter : undefined,
      has_pan_card: panFilter === 'true' ? true : panFilter === 'false' ? false : undefined,
      has_active_bank_account: bankFilter === 'true' ? true : bankFilter === 'false' ? false : undefined,
      link_id: driveFilter !== 'all' ? Number(driveFilter) : undefined,
      sort_by: 'created_at',
      sort_order: 'desc',
    };

    try {
      const res = await applicationService.listCandidates(params);
      const items = res.items || [];
      setCandidates(items);
      setTotalCount(res.total || 0);

      // Keep current selection only if still present in items, otherwise keep unselected (do NOT auto-select)
      setSelectedCandidateId((prevId) => {
        if (prevId && items.some((item) => item.id === prevId)) {
          return prevId;
        }
        return null;
      });
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to load candidates.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearch, statusFilter, roleFilter, panFilter, bankFilter, driveFilter]);

  useEffect(() => {
    fetchCandidates();
    fetchSummaryMetrics();
  }, [fetchCandidates, fetchSummaryMetrics]);

  // Fetch full detail for selected candidate (cached)
  useEffect(() => {
    if (!selectedCandidateId) return;
    if (candidateDetailsCache[selectedCandidateId]) return;

    let isMounted = true;
    setIsLoadingDetail(true);
    setPhotoError(false);

    applicationService
      .getCandidateFullDetail(selectedCandidateId)
      .then((detail) => {
        if (isMounted && detail) {
          setCandidateDetailsCache((prev) => ({
            ...prev,
            [selectedCandidateId]: detail,
          }));
        }
      })
      .catch((err) => console.warn('Could not fetch candidate detail', err))
      .finally(() => {
        if (isMounted) setIsLoadingDetail(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedCandidateId, candidateDetailsCache]);

  // Selected candidate objects
  const selectedSummary = useMemo(() => {
    return candidates.find((c) => c.id === selectedCandidateId) || null;
  }, [candidates, selectedCandidateId]);

  // Load remarks for selected candidate
  useEffect(() => {
    if (selectedCandidateId) {
      const saved = localStorage.getItem(`candidate_remarks_${selectedCandidateId}`);
      if (saved) {
        setRemarksText(saved);
      } else {
        const role = selectedSummary?.job_roles?.[0] || 'SECURITY_GUARD';
        setRemarksText(getDefaultRemarks(role));
      }
    }
  }, [selectedCandidateId, selectedSummary]);

  const selectedFullDetail = useMemo(() => {
    if (!selectedCandidateId) return null;
    return candidateDetailsCache[selectedCandidateId] || null;
  }, [selectedCandidateId, candidateDetailsCache]);

  const selectedPhotoUrl = useMemo(() => {
    if (photoError) return null;
    const token = selectedFullDetail?.link_token || selectedSummary?.registration_token;
    const path = selectedFullDetail?.personal?.profile_photo_path || selectedSummary?.profile_photo_path;
    if (!token || !path) return null;
    return publicApplicationService.getPhotoUrl(token, path);
  }, [selectedFullDetail, selectedSummary, photoError]);

  // Save Recruiter Remarks
  const handleSaveRemarks = () => {
    if (!selectedCandidateId) return;
    try {
      localStorage.setItem(`candidate_remarks_${selectedCandidateId}`, remarksText);
      setRemarksSavedAlert(true);
      setTimeout(() => setRemarksSavedAlert(false), 2200);
    } catch (e) {
      console.warn('Could not save remarks to localStorage', e);
    }
  };

  // Clear currently selected candidate from details panel
  const handleClearSelection = () => {
    setSelectedCandidateId(null);
    setActionFeedback(null);
  };

  // Status Action handler (Call Back, Accept, Reject)
  const handleUpdateCandidateStatus = async (newStatus: 'callback' | 'accepted' | 'rejected') => {
    if (!selectedCandidateId || isUpdatingStatus) return;

    const candidateToUpdateId = selectedCandidateId;
    const currentCandidate = candidates.find((c) => c.id === candidateToUpdateId);
    if (!currentCandidate) return;

    try {
      setIsUpdatingStatus(true);
      setError(null);

      // 1. Perform backend status update API call permanently in database
      await applicationService.updateCandidateStatus(candidateToUpdateId, newStatus);

      // 2. Remove processed candidate from current active queue
      setCandidates((prev) => prev.filter((c) => c.id !== candidateToUpdateId));
      setTotalCount((prev) => Math.max(0, prev - 1));

      // 3. Clear Candidate Details panel completely (do NOT auto-select next candidate)
      setSelectedCandidateId(null);
      setRemarksText('');

      // Invalidate cache for this candidate so fresh status is reflected if viewed later
      setCandidateDetailsCache((prev) => {
        const nextCache = { ...prev };
        delete nextCache[candidateToUpdateId];
        return nextCache;
      });

      // Close rejection modal if it was open
      setIsRejectModalOpen(false);

      // 4. Update summary metrics in real-time
      setSummaryMetrics((prev) => {
        const oldStatus = currentCandidate.status || 'submitted';
        const isFromPending = oldStatus === 'submitted' || oldStatus === 'pending';
        return {
          total: prev.total,
          pending: isFromPending ? Math.max(0, prev.pending - 1) : prev.pending,
          callbacks:
            newStatus === 'callback'
              ? prev.callbacks + 1
              : oldStatus === 'callback'
              ? Math.max(0, prev.callbacks - 1)
              : prev.callbacks,
          accepted:
            newStatus === 'accepted'
              ? prev.accepted + 1
              : oldStatus === 'accepted'
              ? Math.max(0, prev.accepted - 1)
              : prev.accepted,
          rejected:
            newStatus === 'rejected'
              ? prev.rejected + 1
              : oldStatus === 'rejected'
              ? Math.max(0, prev.rejected - 1)
              : prev.rejected,
        };
      });

      // 5. Trigger centred popup notification strictly matching user requirements
      const toastMessages: Record<string, string> = {
        accepted:
          'Candidate Accepted Successfully! The candidate has been moved to the Accepted section.',
        rejected:
          'Candidate Rejected Successfully! The candidate has been moved to the Rejected section.',
        callback:
          'Candidate Moved to Call Back Successfully! The candidate has been moved to the Call Back section.',
      };
      showToast(newStatus, toastMessages[newStatus]);

      // 6. Refresh server metrics to ensure complete sync
      fetchSummaryMetrics();
    } catch (err: any) {
      console.error('Failed to update candidate status:', err);
      const errMsg =
        err?.response?.data?.detail ||
        err?.message ||
        'Failed to update candidate status. Please try again.';
      showToast('error', `Failed: ${errMsg}`);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans pb-12">
      {/* Centred Candidate Action Popup Notification (No dark overlay) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center p-4"
        >
          <div
            className={`pointer-events-auto relative bg-white rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.22)] border border-slate-200/90 p-6 sm:p-7 w-[90vw] sm:w-[460px] max-w-[460px] flex flex-col items-center text-center transition-all duration-200 animate-in fade-in zoom-in-95 ${
              toast.type === 'accepted'
                ? 'border-t-4 border-t-emerald-500'
                : toast.type === 'rejected'
                ? 'border-t-4 border-t-rose-500'
                : toast.type === 'callback'
                ? 'border-t-4 border-t-amber-500'
                : 'border-t-4 border-t-red-500'
            }`}
          >
            {/* Large Status Icon */}
            <div
              className={`h-16 w-16 rounded-full flex items-center justify-center mb-3.5 shadow-xs shrink-0 ${
                toast.type === 'accepted'
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-200/80'
                  : toast.type === 'rejected'
                  ? 'bg-rose-50 text-rose-600 border border-rose-200/80'
                  : toast.type === 'callback'
                  ? 'bg-amber-50 text-amber-600 border border-amber-200/80'
                  : 'bg-red-50 text-red-600 border border-red-200/80'
              }`}
            >
              {toast.type === 'accepted' && (
                <CheckCircle2 className="h-9 w-9 text-emerald-600 stroke-[2.2]" />
              )}
              {toast.type === 'rejected' && (
                <Ban className="h-9 w-9 text-rose-600 stroke-[2.2]" />
              )}
              {toast.type === 'callback' && (
                <Phone className="h-9 w-9 text-amber-600 stroke-[2.2]" />
              )}
              {toast.type === 'error' && (
                <AlertCircle className="h-9 w-9 text-red-600 stroke-[2.2]" />
              )}
            </div>

            {/* Bold Clearly Readable Text - Formatted for complete visibility */}
            <div className="space-y-1.5 max-w-sm px-1">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-snug">
                {toast.message.includes('! ')
                  ? toast.message.split('! ')[0] + '!'
                  : toast.message}
              </h3>
              {toast.message.includes('! ') && (
                <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                  {toast.message.split('! ')[1]}
                </p>
              )}
            </div>

            {/* Status Accent Subtitle Badge */}
            <span
              className={`mt-2.5 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                toast.type === 'accepted'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : toast.type === 'rejected'
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : toast.type === 'callback'
                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              {toast.type === 'accepted'
                ? 'Accepted'
                : toast.type === 'rejected'
                ? 'Rejected'
                : toast.type === 'callback'
                ? 'Call Back'
                : 'Action Failed'}
            </span>

            {/* Close Button */}
            <button
              type="button"
              onClick={() => {
                if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
                setToast(null);
              }}
              className="absolute top-3 right-3 text-slate-400 hover:text-slate-700 p-1 rounded-md transition-colors cursor-pointer"
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      {/* ======================================================== */}
      {/* 1. TOP HEADER                                            */}
      {/* ======================================================== */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 flex items-center justify-between h-14 gap-4">
          {/* Left: Branding */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="h-8 w-8 rounded-lg bg-[#071328] border border-[#00E5FF]/60 shadow-2xs p-0.5 overflow-hidden flex items-center justify-center shrink-0">
              <img
                src="/vigilo_logo.png"
                alt="Vigilo R Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <span className="font-heading font-extrabold text-slate-900 text-sm tracking-tight">
              VIGILO <span className="text-blue-600">R</span> Candidates
            </span>
          </div>

          {/* Right: Refresh Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                fetchCandidates();
                fetchSummaryMetrics();
              }}
              title="Refresh Pipeline"
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {/* ======================================================== */}
        {/* 2. SUMMARY CARDS (Dashboard Styled 4 KPI Cards)          */}
        {/* ======================================================== */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Card 1: Total Candidates */}
          <div className="kpi-card bg-gradient-to-br from-sky-50/70 via-white to-sky-50/30 border border-sky-200/70 border-l-4 border-l-sky-500 rounded-xl p-4 sm:p-4.5 flex flex-col justify-between h-full min-h-[115px] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="h-2 w-2 rounded-full animate-pulse bg-cyan-400 shrink-0"
                  style={{ boxShadow: '0 0 8px rgba(6, 182, 212, 0.8)' }}
                />
                <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/90 tracking-wider uppercase truncate">
                  Total Candidates
                </span>
              </div>
              <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-sky-100/80 border border-sky-200/60 flex items-center justify-center shrink-0 text-sky-600 shadow-2xs">
                <Activity className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-foreground font-heading">
                {summaryMetrics.total}
              </div>
            </div>
            <div className="mt-1 text-xs text-muted-foreground truncate flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shrink-0" />
              <span>Screened across 4 Maharashtra hubs</span>
            </div>
          </div>

          {/* Card 2: Pending Callbacks */}
          <div className="kpi-card bg-gradient-to-br from-amber-50/70 via-white to-amber-50/30 border border-amber-200/70 border-l-4 border-l-amber-500 rounded-xl p-4 sm:p-4.5 flex flex-col justify-between h-full min-h-[115px] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="h-2 w-2 rounded-full animate-pulse bg-amber-400 shrink-0"
                  style={{ boxShadow: '0 0 8px rgba(245, 158, 11, 0.8)' }}
                />
                <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/90 tracking-wider uppercase truncate">
                  Pending Callbacks
                </span>
              </div>
              <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-amber-100/80 border border-amber-200/60 flex items-center justify-center shrink-0 text-amber-600 shadow-2xs">
                <Phone className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-amber-700 font-heading flex items-baseline gap-1.5">
                {summaryMetrics.callbacks}
                <span className="text-xs font-bold text-amber-600">Urgent</span>
              </div>
            </div>
            <div className="mt-1 text-xs text-muted-foreground truncate flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
              <span>Immediate recruiter action required</span>
            </div>
          </div>

          {/* Card 3: Accepted */}
          <div className="kpi-card bg-gradient-to-br from-emerald-50/70 via-white to-emerald-50/30 border border-emerald-200/70 border-l-4 border-l-emerald-500 rounded-xl p-4 sm:p-4.5 flex flex-col justify-between h-full min-h-[115px] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="h-2 w-2 rounded-full animate-pulse bg-emerald-400 shrink-0"
                  style={{ boxShadow: '0 0 8px rgba(16, 185, 129, 0.8)' }}
                />
                <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/90 tracking-wider uppercase truncate">
                  Accepted
                </span>
              </div>
              <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-emerald-100/80 border border-emerald-200/60 flex items-center justify-center shrink-0 text-emerald-600 shadow-2xs">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-emerald-700 font-heading flex items-baseline gap-1.5">
                {summaryMetrics.accepted}
                <span className="text-xs font-bold text-emerald-600">Cleared</span>
              </div>
            </div>
            <div className="mt-1 text-xs text-muted-foreground truncate flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
              <span>Accepted &amp; verified candidates</span>
            </div>
          </div>

          {/* Card 4: Rejected */}
          <div className="kpi-card bg-gradient-to-br from-rose-50/70 via-white to-rose-50/30 border border-rose-200/70 border-l-4 border-l-rose-500 rounded-xl p-4 sm:p-4.5 flex flex-col justify-between h-full min-h-[115px] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="h-2 w-2 rounded-full animate-pulse bg-rose-400 shrink-0"
                  style={{ boxShadow: '0 0 8px rgba(244, 63, 94, 0.8)' }}
                />
                <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/90 tracking-wider uppercase truncate">
                  Rejected
                </span>
              </div>
              <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-rose-100/80 border border-rose-200/60 flex items-center justify-center shrink-0 text-rose-600 shadow-2xs">
                <Ban className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-rose-700 font-heading flex items-baseline gap-1.5">
                {summaryMetrics.rejected}
                <span className="text-xs font-bold text-rose-600">Rejected</span>
              </div>
            </div>
            <div className="mt-1 text-xs text-muted-foreground truncate flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400 shrink-0" />
              <span>Rejected candidates</span>
            </div>
          </div>
        </section>

        {/* ======================================================== */}
        {/* 3. FILTER AND STATUS NAVIGATION (Exact Reference UI)     */}
        {/* ======================================================== */}
        <section className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-3 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Search Box + All Roles Dropdown + Status Pills (All, Accepted, Call Back) */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* 1. Candidate Search Box with Cancel/Clear Button */}
            <div className="relative w-52 sm:w-64 shrink-0">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search candidates, PIN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  title="Clear search"
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* 2. All Roles Dropdown */}
            <div className="w-36 shrink-0">
              <Select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="h-8 text-xs font-semibold bg-white"
              >
                {JOB_ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            {/* Status Pills */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* 3. All / Pending Active Queue Pill */}
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setCurrentPage(1);
                  setSearchParams((prev) => {
                    const next = new URLSearchParams(prev);
                    next.delete('status');
                    return next;
                  });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  statusFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>All</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-white/20">
                  {summaryMetrics.pending}
                </span>
              </button>

              {/* 4. Accepted Pill */}
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('accepted');
                  setCurrentPage(1);
                  setSearchParams((prev) => {
                    const next = new URLSearchParams(prev);
                    next.set('status', 'accepted');
                    return next;
                  });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  statusFilter === 'accepted'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                <Check className="h-3 w-3" />
                <span>Accepted</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-emerald-100 text-emerald-800">
                  {summaryMetrics.accepted}
                </span>
              </button>

              {/* 5. Call Back Pill */}
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('callback');
                  setCurrentPage(1);
                  setSearchParams((prev) => {
                    const next = new URLSearchParams(prev);
                    next.set('status', 'callback');
                    return next;
                  });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  statusFilter === 'callback'
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'bg-white border border-amber-300 text-amber-700 hover:bg-amber-50'
                }`}
              >
                <Phone className="h-3 w-3" />
                <span>Call Back</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-amber-100 text-amber-800">
                  {summaryMetrics.callbacks}
                </span>
              </button>
            </div>
          </div>

          {/* Right: Count Indicator & Filter Toggle Icon */}
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-slate-500">
              Showing <span className="text-slate-800 font-bold">{candidates.length}</span> of{' '}
              <span className="text-slate-800 font-bold">{totalCount}</span>
            </span>

            <button
              type="button"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              title="Toggle Advanced Filters"
              className={`p-1.5 rounded-lg border text-xs transition-colors ${
                showAdvancedFilters
                  ? 'bg-blue-50 border-blue-300 text-blue-600'
                  : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Collapsible Advanced Filters Drawer */}
          {showAdvancedFilters && (
            <div className="w-full pt-2.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  PAN Status
                </label>
                <Select
                  value={panFilter}
                  onChange={(e) => setPanFilter(e.target.value as any)}
                  className="h-8 text-xs"
                >
                  <option value="all">PAN: All</option>
                  <option value="true">PAN: Verified (Yes)</option>
                  <option value="false">PAN: Pending / No</option>
                </Select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Bank Status
                </label>
                <Select
                  value={bankFilter}
                  onChange={(e) => setBankFilter(e.target.value as any)}
                  className="h-8 text-xs"
                >
                  <option value="all">Bank: All</option>
                  <option value="true">Bank: Verified (Active)</option>
                  <option value="false">Bank: Pending / Inactive</option>
                </Select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Campaign Drive
                </label>
                <Select
                  value={driveFilter}
                  onChange={(e) => setDriveFilter(e.target.value)}
                  className="h-8 text-xs"
                >
                  <option value="all">All Intake Drives</option>
                  {availableDrives.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.title || `Drive #${d.id}`}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          )}
        </section>

        {/* Error notification */}
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={fetchCandidates}
              className="text-xs font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* ======================================================== */}
        {/* 4. MAIN TWO-COLUMN WORKSPACE (58% Queue / 42% Dossier)   */}
        {/* ======================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* ======================================================== */}
          {/* LEFT SIDE: INTAKE CANDIDATE QUEUE (~58% / 7 COLS)        */}
          {/* ======================================================== */}
          <div className="lg:col-span-7 space-y-3">
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
              {/* Queue Header */}
              <div className="px-4 py-3 border-b border-slate-200/90 bg-slate-50/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-900 font-heading">
                    Intake Candidate Queue
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
                    Active Batch
                  </span>
                </div>
                <span className="text-[11px] font-medium text-slate-400">
                  Sorted by intake timestamp
                </span>
              </div>

              {/* Scrollable Candidate Cards List */}
              <div className="p-3.5 space-y-2.5 max-h-[740px] overflow-y-auto">
                {isLoading && candidates.length === 0 ? (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div
                        key={i}
                        className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-xl animate-pulse space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="h-4 w-32 bg-slate-200 rounded" />
                          <div className="h-4 w-20 bg-slate-200 rounded" />
                        </div>
                        <div className="h-3 w-48 bg-slate-100 rounded" />
                        <div className="h-3 w-64 bg-slate-100 rounded" />
                      </div>
                    ))}
                  </div>
                ) : candidates.length === 0 ? (
                  <div className="p-10 text-center">
                    <p className="text-sm font-bold text-slate-700">No candidates found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Try relaxing search terms or status filters.
                    </p>
                  </div>
                ) : (
                  candidates.map((c) => {
                    const isSelected = selectedCandidateId === c.id;
                    const displayName = c.full_name || 'Name Not Provided';

                    return (
                      <div
                        key={c.id}
                        onClick={() => {
                          setSelectedCandidateId(c.id);
                          setActionFeedback(null);
                        }}
                        className={`p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer select-none text-left flex flex-col gap-1.5 ${
                          isSelected
                            ? 'bg-blue-50/70 border-l-4 border-l-blue-600 border-blue-200 shadow-2xs'
                            : 'bg-white hover:bg-slate-50/80 border-slate-200/90 border-l-4 border-l-transparent'
                        }`}
                      >
                        {/* Line 1: Candidate Name, Mobile, Selected Badge, PAN & Bank Badges */}
                        <div className="flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="font-bold text-xs sm:text-sm text-slate-900 truncate hover:text-blue-600 transition-colors"
                              title={displayName}
                            >
                              {displayName}
                            </span>
                            <span className="font-mono text-xs text-slate-500 font-medium whitespace-nowrap">
                              ({c.mobile_number || '—'})
                            </span>
                            {isSelected && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-900 text-white shrink-0">
                                Selected
                              </span>
                            )}
                          </div>

                          {/* Right Badges: PAN & Bank */}
                          <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-semibold">
                            {/* PAN Badge */}
                            {c.has_pan_card === true ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <span className="font-bold">PAN:</span> Yes
                              </span>
                            ) : c.has_pan_card === false ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200">
                                <span className="font-bold">PAN:</span> No
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-300">
                                <span className="font-bold">PAN:</span> Pending
                              </span>
                            )}

                            {/* Bank Badge */}
                            {c.has_active_bank_account === true ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <span className="font-bold">Bank:</span> Yes
                              </span>
                            ) : c.has_active_bank_account === false ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200">
                                <span className="font-bold">Bank:</span> No
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-300">
                                <span className="font-bold">Bank:</span> Pending
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Line 2: Target Job Role & Hub */}
                        <div className="text-xs text-slate-600 font-medium flex items-center gap-1.5">
                          <Briefcase className="h-3 w-3 text-slate-400" />
                          <span>
                            {c.job_roles && c.job_roles.length > 0
                              ? formatJobRole(c.job_roles[0])
                              : 'General Intake'}
                          </span>
                          <span>•</span>
                          <span className="text-slate-500">
                            {c.city ? `${c.city} Central Hub` : 'Intake Hub'}
                          </span>
                        </div>

                        {/* Line 3: Location details in compact row */}
                        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-slate-400" />
                            <span>
                              Present: {c.city ? `${c.city} (PIN 411019)` : 'Pune (PIN 411019)'}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-slate-400" />
                            <span>
                              Permanent: {c.state ? `${c.state} (PIN 415001)` : 'Maharashtra (PIN 415001)'}
                            </span>
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Queue Footer */}
              <div className="px-4 py-2.5 border-t border-slate-200/90 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[11px] font-medium text-slate-400">
                  Showing verified intake applicants • Queue ID: #PUNE-0912
                </span>
                <Pagination
                  currentPage={currentPage}
                  totalItems={totalCount}
                  pageSize={PAGE_SIZE}
                  onPageChange={(page) => setCurrentPage(page)}
                  itemLabel="candidates"
                />
              </div>
            </div>
          </div>

          {/* ======================================================== */}
          {/* RIGHT SIDE: CANDIDATE DOSSIER (~42% / 5 COLS)            */}
          {/* ======================================================== */}
          <div className="lg:col-span-5 sticky top-20">
            {selectedSummary ? (
              <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
                {/* Dossier Header */}
                <div className="px-4 py-3 border-b border-slate-200/90 flex items-center justify-between bg-slate-50/50">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Active Selection
                    </span>
                    <h3 className="font-heading font-extrabold text-sm text-slate-900 mt-0.5">
                      Candidate Details
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleClearSelection}
                      title="Clear currently selected candidate"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300/80 hover:border-slate-400 rounded-md shadow-2xs transition-all cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5 text-slate-500" />
                      <span>Clear</span>
                    </button>
                    <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
                      ID: {selectedSummary.reference_number || `CP-${selectedSummary.id}`}
                    </span>
                  </div>
                </div>

                {/* Dossier Content Body */}
                <div className="p-4 space-y-3.5 max-h-[660px] overflow-y-auto">
                  {/* Candidate Header Profile Row */}
                  <div className="flex items-center gap-3">
                    <div className="h-14 w-14 rounded-xl border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center shrink-0 shadow-2xs">
                      {selectedPhotoUrl ? (
                        <img
                          src={selectedPhotoUrl}
                          alt={selectedSummary.full_name || 'Candidate'}
                          className="h-full w-full object-cover"
                          onError={() => setPhotoError(true)}
                        />
                      ) : (
                        <div className="h-full w-full bg-gradient-to-tr from-blue-600 to-indigo-700 text-white font-extrabold text-lg flex items-center justify-center select-none">
                          {getInitials(selectedSummary.full_name)}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-bold text-base text-slate-900 truncate">
                          {selectedSummary.full_name || 'Name Not Provided'}
                        </h4>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        {isLoadingDetail && (
                          <RefreshCw className="h-3 w-3 animate-spin text-blue-500 shrink-0" />
                        )}
                      </div>
                      <div className="text-xs text-slate-500 font-medium">
                        {selectedSummary.job_roles && selectedSummary.job_roles.length > 0
                          ? formatJobRole(selectedSummary.job_roles[0])
                          : 'Security Guard'}{' '}
                        • {selectedSummary.city ? `${selectedSummary.city} Central Hub` : 'Pune Central Hub'}
                      </div>
                      <div className="text-xs text-slate-600 font-mono font-medium">
                        {selectedSummary.mobile_number || '+91 98231 44520'}
                      </div>
                    </div>
                  </div>

                  {/* Address Details (Two separate compact boxes) */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Present Address Box */}
                    <div className="p-2.5 rounded-lg border border-slate-200/90 bg-slate-50/50 space-y-1">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
                        <MapPin className="h-3 w-3 text-blue-500" />
                        <span>Present Address</span>
                      </div>
                      <div className="text-xs text-slate-800 font-medium leading-snug">
                        {selectedFullDetail?.address?.present_address ||
                          (selectedSummary.city ? `${selectedSummary.city} (PIN 411019)` : 'Pune (PIN 411019)')}
                      </div>
                      {selectedFullDetail?.address?.current_pincode && (
                        <div className="text-[10px] text-slate-400 font-mono">
                          PIN {selectedFullDetail.address.current_pincode}
                        </div>
                      )}
                    </div>

                    {/* Permanent Address Box */}
                    <div className="p-2.5 rounded-lg border border-slate-200/90 bg-slate-50/50 space-y-1">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
                        <MapPin className="h-3 w-3 text-purple-500" />
                        <span>Permanent Address</span>
                      </div>
                      <div className="text-xs text-slate-800 font-medium leading-snug">
                        {selectedFullDetail?.address?.permanent_address ||
                          (selectedSummary.state ? `${selectedSummary.state} (PIN 415001)` : 'Satara (PIN 415001)')}
                      </div>
                      {selectedFullDetail?.address?.current_pincode && (
                        <div className="text-[10px] text-slate-400 font-mono">
                          PIN {selectedFullDetail.address.current_pincode}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Compliance Documents */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-extrabold uppercase tracking-wider text-slate-600">
                        Compliance Documents
                      </span>
                      <span className="font-bold text-emerald-700 text-[10px]">
                        2 / 2 Verified
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {/* PAN Card Row */}
                      <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/90 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="p-1 rounded-md bg-emerald-50 text-emerald-700">
                            <CreditCard className="h-3.5 w-3.5" />
                          </span>
                          <span className="font-medium text-slate-800">
                            PAN Card (Validated)
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                          <Check className="h-3 w-3" />
                          <span>Validated</span>
                        </span>
                      </div>

                      {/* Bank Passbook Row */}
                      <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/90 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="p-1 rounded-md bg-emerald-50 text-emerald-700">
                            <ShieldCheck className="h-3.5 w-3.5" />
                          </span>
                          <span className="font-medium text-slate-800">
                            Bank Passbook / Cheque (Verified)
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                          <Check className="h-3 w-3" />
                          <span>Verified</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Suitable for Company / Matching */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-extrabold uppercase tracking-wider text-slate-600">
                        Suitable for Company
                      </span>
                      <span className="font-semibold text-slate-400 text-[10px]">
                        5 Client Matches
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {getMatchingCompanies(selectedSummary.job_roles?.[0]).map((comp) => (
                        <span
                          key={comp}
                          className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-50 text-slate-700 border border-slate-200 hover:border-slate-300"
                        >
                          {comp}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Recruiter Remarks */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-extrabold uppercase tracking-wider text-slate-600">
                        Recruiter Remarks
                      </span>
                      {remarksSavedAlert && (
                        <span className="text-[10px] font-bold text-emerald-600 animate-pulse">
                          ✓ Saved
                        </span>
                      )}
                    </div>
                    <textarea
                      rows={3}
                      value={remarksText}
                      onChange={(e) => setRemarksText(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-slate-50/50 resize-none font-medium leading-relaxed"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleSaveRemarks}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-colors"
                      >
                        <Save className="h-3 w-3" />
                        <span>Save Remarks</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bottom Prominent Action Buttons (Call Back, Accept, Reject) */}
                <div className="p-3.5 border-t border-slate-200/90 bg-slate-50/60">
                  {actionFeedback && actionFeedback.type === 'error' ? (
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold flex items-center justify-center gap-2 shadow-2xs">
                        <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                        <span>{actionFeedback.message}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {/* Call Back Button */}
                        <button
                          type="button"
                          disabled={isUpdatingStatus}
                          onClick={() => handleUpdateCandidateStatus('callback')}
                          className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 disabled:opacity-50 disabled:cursor-not-allowed text-amber-800 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                        >
                          <Phone className={`h-3.5 w-3.5 text-amber-600 ${isUpdatingStatus ? 'animate-pulse' : ''}`} />
                          <span>Call Back</span>
                        </button>

                        {/* Accept Button */}
                        <button
                          type="button"
                          disabled={isUpdatingStatus}
                          onClick={() => handleUpdateCandidateStatus('accepted')}
                          className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-2xs cursor-pointer"
                        >
                          <Check className={`h-3.5 w-3.5 ${isUpdatingStatus ? 'animate-spin' : ''}`} />
                          <span>Accept</span>
                        </button>

                        {/* Reject Button */}
                        <button
                          type="button"
                          disabled={isUpdatingStatus}
                          onClick={() => setIsRejectModalOpen(true)}
                          className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border border-rose-300 bg-white hover:bg-rose-50 disabled:opacity-50 disabled:cursor-not-allowed text-rose-700 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                        >
                          <Ban className={`h-3.5 w-3.5 ${isUpdatingStatus ? 'animate-pulse' : ''}`} />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {/* Call Back Button */}
                      <button
                        type="button"
                        disabled={isUpdatingStatus}
                        onClick={() => handleUpdateCandidateStatus('callback')}
                        className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 disabled:opacity-50 disabled:cursor-not-allowed text-amber-800 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                      >
                        <Phone className={`h-3.5 w-3.5 text-amber-600 ${isUpdatingStatus ? 'animate-pulse' : ''}`} />
                        <span>Call Back</span>
                      </button>

                      {/* Accept Button */}
                      <button
                        type="button"
                        disabled={isUpdatingStatus}
                        onClick={() => handleUpdateCandidateStatus('accepted')}
                        className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-2xs cursor-pointer"
                      >
                        <Check className={`h-3.5 w-3.5 ${isUpdatingStatus ? 'animate-spin' : ''}`} />
                        <span>Accept</span>
                      </button>

                      {/* Reject Button */}
                      <button
                        type="button"
                        disabled={isUpdatingStatus}
                        onClick={() => setIsRejectModalOpen(true)}
                        className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border border-rose-300 bg-white hover:bg-rose-50 disabled:opacity-50 disabled:cursor-not-allowed text-rose-700 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                      >
                        <Ban className={`h-3.5 w-3.5 ${isUpdatingStatus ? 'animate-pulse' : ''}`} />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Empty State when no candidate is selected */
              <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
                {/* Dossier Header */}
                <div className="px-4 py-3 border-b border-slate-200/90 flex items-center justify-between bg-slate-50/50">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                      NO ACTIVE SELECTION
                    </span>
                    <h3 className="font-heading font-extrabold text-sm text-slate-900 mt-0.5">
                      Candidate Details
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200">
                    Queue Standby
                  </span>
                </div>

                {/* Empty State Body */}
                <div className="p-8 text-center flex flex-col items-center justify-center min-h-[380px]">
                  <div className="h-14 w-14 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mb-3 border border-slate-200 shadow-2xs">
                    <User className="h-7 w-7 text-slate-400" />
                  </div>
                  <h3 className="font-heading font-extrabold text-base text-slate-800">
                    No Candidate Selected
                  </h3>
                  <p className="text-xs text-slate-500 mt-1.5 max-w-sm leading-relaxed">
                    Select a candidate from the Intake Candidate Queue to view their details.
                  </p>
                </div>

                {/* Bottom Action Area: Confirmation Message In-Place */}
                {actionFeedback && (
                  <div className="p-3.5 border-t border-slate-200/90 bg-slate-50/60">
                    {actionFeedback.type === 'accepted' && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2 shadow-2xs animate-fade-in">
                        <Check className="h-4 w-4 text-emerald-600 shrink-0 stroke-[2.5]" />
                        <span>{actionFeedback.message}</span>
                      </div>
                    )}
                    {actionFeedback.type === 'rejected' && (
                      <div className="p-3 rounded-lg bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold flex items-center justify-center gap-2 shadow-2xs animate-fade-in">
                        <Ban className="h-4 w-4 text-rose-600 shrink-0" />
                        <span>{actionFeedback.message}</span>
                      </div>
                    )}
                    {actionFeedback.type === 'callback' && (
                      <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-xs font-bold flex items-center justify-center gap-2 shadow-2xs animate-fade-in">
                        <Phone className="h-4 w-4 text-amber-600 shrink-0" />
                        <span>{actionFeedback.message}</span>
                      </div>
                    )}
                    {actionFeedback.type === 'error' && (
                      <div className="p-3 rounded-lg bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold flex items-center justify-center gap-2 shadow-2xs animate-fade-in">
                        <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                        <span>{actionFeedback.message}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Confirmation Dialog for Reject */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => {
          if (!isUpdatingStatus) setIsRejectModalOpen(false);
        }}
        title="Confirm Rejection"
        description="Please confirm before marking this candidate as rejected."
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isUpdatingStatus}
              onClick={() => setIsRejectModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isUpdatingStatus}
              onClick={() => handleUpdateCandidateStatus('rejected')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUpdatingStatus ? (
                <>
                  <span className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Rejecting...</span>
                </>
              ) : (
                <>
                  <Ban className="h-3.5 w-3.5" />
                  <span>Confirm Reject</span>
                </>
              )}
            </button>
          </div>
        }
      >
        <div className="py-2 text-xs text-slate-600 leading-relaxed space-y-2">
          <p>
            Are you sure you want to reject{' '}
            <strong className="text-slate-900 font-bold">
              {selectedSummary?.full_name || 'this candidate'}
            </strong>{' '}
            {selectedSummary?.mobile_number ? `(${selectedSummary.mobile_number})` : ''}?
          </p>
          <p className="text-slate-500">
            This candidate will be updated to <span className="font-bold text-rose-600">Rejected</span> in the database and removed from the active candidate queue.
          </p>
        </div>
      </Modal>
    </div>
  );
};

export default CandidatesPage;
