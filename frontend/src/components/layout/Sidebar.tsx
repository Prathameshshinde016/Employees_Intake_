import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Link2,
  Users,
  MessageSquare,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  CheckCircle2,
  Phone,
  Ban,
} from 'lucide-react';
import { applicationService } from '@/services/applicationService';

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  name: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard, exact: true },
  { name: 'Application Links', path: '/links', icon: Link2 },
  { name: 'Candidates', path: '/candidates', icon: Users },
  { name: 'Templates', path: '/templates', icon: MessageSquare },
  { name: 'Analytics', path: '/analytics', icon: BarChart3 },
];

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  const searchParams = new URLSearchParams(location.search);
  const currentStatus = searchParams.get('status')?.toLowerCase();

  const isCandidateRoute = location.pathname.startsWith('/candidates');

  // Maintain expanded/collapsed dropdown state for Candidates
  const [isCandidatesOpen, setIsCandidatesOpen] = useState(() => isCandidateRoute);

  useEffect(() => {
    if (isCandidateRoute) {
      setIsCandidatesOpen(true);
    }
  }, [isCandidateRoute]);

  // Real-time candidate counts for Accepted, Call Back, Rejected
  const [candidateCounts, setCandidateCounts] = useState<{
    accepted: number;
    callback: number;
    rejected: number;
  }>({
    accepted: 0,
    callback: 0,
    rejected: 0,
  });

  const fetchCandidateCounts = useCallback(async () => {
    try {
      const [callbackRes, acceptedRes, rejectedRes] = await Promise.all([
        applicationService.listCandidates({ limit: 1, status: 'callback' }),
        applicationService.listCandidates({ limit: 1, status: 'accepted' }),
        applicationService.listCandidates({ limit: 1, status: 'rejected' }),
      ]);
      setCandidateCounts({
        callback: callbackRes?.total || 0,
        accepted: acceptedRes?.total || 0,
        rejected: rejectedRes?.total || 0,
      });
    } catch (err) {
      console.warn('Could not fetch candidate sidebar counts', err);
    }
  }, []);

  // Fetch counts on mount and on route or search change
  useEffect(() => {
    fetchCandidateCounts();
  }, [fetchCandidateCounts, location.pathname, location.search]);

  // Listen to custom status change events triggered from CandidatesPage
  useEffect(() => {
    const handleUpdate = () => {
      fetchCandidateCounts();
    };
    window.addEventListener('vigilo:candidate-counts-changed', handleUpdate);
    return () => {
      window.removeEventListener('vigilo:candidate-counts-changed', handleUpdate);
    };
  }, [fetchCandidateCounts]);

  const isLinkActive = (path: string, exact?: boolean) => {
    if (exact) {
      return location.pathname === path || location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(path);
  };

  const handleCandidatesClick = () => {
    if (isCollapsed) {
      onToggleCollapse();
      setIsCandidatesOpen(true);
      navigate('/candidates');
      return;
    }

    if (!isCandidateRoute) {
      setIsCandidatesOpen(true);
      navigate('/candidates');
    } else {
      setIsCandidatesOpen((prev) => !prev);
    }
  };

  const handleChevronToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (isCollapsed) {
      onToggleCollapse();
      setIsCandidatesOpen(true);
    } else {
      setIsCandidatesOpen((prev) => !prev);
    }
  };

  const CANDIDATE_SUBMENU = [
    {
      name: 'Accepted',
      status: 'accepted',
      path: '/candidates?status=accepted',
      icon: CheckCircle2,
      iconColor: 'text-emerald-400',
      badgeBg: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
      activeClass: 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200 font-semibold shadow-xs',
      count: candidateCounts.accepted,
    },
    {
      name: 'Call Back',
      status: 'callback',
      path: '/candidates?status=callback',
      icon: Phone,
      iconColor: 'text-amber-400',
      badgeBg: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
      activeClass: 'bg-amber-950/60 border-amber-500/40 text-amber-200 font-semibold shadow-xs',
      count: candidateCounts.callback,
    },
    {
      name: 'Rejected',
      status: 'rejected',
      path: '/candidates?status=rejected',
      icon: Ban,
      iconColor: 'text-rose-400',
      badgeBg: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
      activeClass: 'bg-rose-950/60 border-rose-500/40 text-rose-200 font-semibold shadow-xs',
      count: candidateCounts.rejected,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          role="presentation"
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden transition-opacity duration-200"
        />
      )}

      {/* Main Sidebar Element */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-[#0A1128] text-slate-200 border-r border-[#162447] transition-all duration-200 ease-in-out ${
          isMobileOpen
            ? 'translate-x-0 w-[280px]'
            : '-translate-x-full lg:translate-x-0'
        } ${isCollapsed ? 'lg:w-[68px]' : 'lg:w-[248px]'}`}
      >
        {/* Sidebar Brand Header */}
        <div className="flex h-[60px] items-center justify-between px-4 border-b border-[#162447] shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#071328] border border-[#00E5FF]/60 shadow-md shadow-[#00E5FF]/20 p-1 overflow-hidden">
              <img
                src="/vigilo_logo.png"
                alt="Vigilo R Logo"
                className="h-full w-full object-contain"
              />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col min-w-0 transition-opacity duration-150">
                <span className="font-heading text-sm font-extrabold tracking-tight text-white truncate leading-tight">
                  VIGILO <span className="text-[#00E5FF]">R</span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#00E5FF] truncate leading-tight">
                  Recruitment
                </span>
              </div>
            )}
          </div>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 lg:hidden transition-colors cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Section */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const isCandidatesItem = item.path === '/candidates';
            const active = isLinkActive(item.path, item.exact);
            const Icon = item.icon;

            if (isCandidatesItem) {
              const isMainCandidatesActive =
                active && (!currentStatus || currentStatus === 'all');
              const isSubCandidatesActive =
                active && (currentStatus === 'accepted' || currentStatus === 'callback' || currentStatus === 'rejected');

              return (
                <div key={item.path} className="space-y-1">
                  <div
                    onClick={handleCandidatesClick}
                    title={isCollapsed ? item.name : undefined}
                    className={`group relative flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isMainCandidatesActive
                        ? 'bg-gradient-to-r from-blue-600 via-blue-600 to-blue-700 text-white font-semibold shadow-md shadow-blue-600/30 border border-blue-400/30'
                        : isSubCandidatesActive
                        ? 'bg-blue-950/70 text-blue-200 font-semibold border border-blue-700/40'
                        : 'text-slate-400 hover:text-white hover:bg-blue-950/40 border border-transparent'
                    } ${isCollapsed ? 'justify-center px-0' : ''}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                          active ? 'text-white' : 'text-slate-400 group-hover:text-amber-300'
                        }`}
                      />
                      {!isCollapsed && <span className="truncate">{item.name}</span>}
                    </div>

                    {!isCollapsed && (
                      <button
                        type="button"
                        onClick={handleChevronToggle}
                        aria-label={isCandidatesOpen ? 'Collapse Candidates menu' : 'Expand Candidates menu'}
                        className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-blue-800/40 transition-colors cursor-pointer"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            isCandidatesOpen ? 'rotate-180 text-blue-300' : 'text-slate-400'
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {/* Candidates Dropdown Submenu */}
                  {!isCollapsed && isCandidatesOpen && (
                    <div className="mt-1 ml-3.5 pl-2.5 border-l border-slate-700/60 space-y-1 py-1">
                      {CANDIDATE_SUBMENU.map((sub) => {
                        const isSubActive =
                          location.pathname === '/candidates' && currentStatus === sub.status;
                        const SubIcon = sub.icon;

                        return (
                          <NavLink
                            key={sub.status}
                            to={sub.path}
                            onClick={() => onCloseMobile()}
                            className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-all duration-150 border ${
                              isSubActive
                                ? sub.activeClass
                                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-blue-950/40'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <SubIcon className={`h-3.5 w-3.5 shrink-0 ${sub.iconColor}`} />
                              <span className="truncate">{sub.name}</span>
                            </div>
                            <span
                              className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold tabular-nums shrink-0 ${
                                isSubActive
                                  ? sub.badgeBg
                                  : 'bg-slate-800/80 text-slate-400 group-hover:text-slate-300'
                              }`}
                            >
                              {sub.count}
                            </span>
                          </NavLink>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => onCloseMobile()}
                title={isCollapsed ? item.name : undefined}
                className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all duration-150 ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 via-blue-600 to-blue-700 text-white font-semibold shadow-md shadow-blue-600/30 border border-blue-400/30'
                    : 'text-slate-400 hover:text-white hover:bg-blue-950/40 border border-transparent'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                    active ? 'text-white' : 'text-slate-400 group-hover:text-amber-300'
                  }`}
                />
                {!isCollapsed && <span className="truncate">{item.name}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Footer / Collapse Toggle */}
        <div className="p-3 border-t border-[#162447] shrink-0">
          {/* Desktop Collapse Toggle Button */}
          <div className="hidden lg:flex justify-end">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="flex h-8 items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer w-full text-xs"
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-medium">
                  <ChevronLeft className="h-4 w-4" />
                  <span>Collapse Menu</span>
                </div>
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
