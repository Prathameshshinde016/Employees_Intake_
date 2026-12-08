import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  LogOut,
  AlertCircle,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';

interface TopbarProps {
  onOpenMobileSidebar: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileSidebar }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Dynamic user profile from session
  const [currentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('auth_user') || '{}');
    } catch {
      return {};
    }
  });

  const userName = currentUser?.name || 'Recruiter Admin';
  const userRole = currentUser?.role || 'Recruiter Admin';
  const userAvatar =
    currentUser?.avatar ||
    (userName
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'RA');

  // Close dropdown on outside click or escape key press
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

  // Dynamic breadcrumb label resolver
  const getBreadcrumb = () => {
    const p = location.pathname;
    if (p === '/' || p === '/dashboard') {
      return { section: 'Operations', current: 'Dashboard' };
    }
    if (p.startsWith('/links/')) {
      return { section: 'Application Links', current: 'Drive Details' };
    }
    if (p === '/links') {
      return { section: 'Operations', current: 'Application Links' };
    }
    if (p.startsWith('/candidates/')) {
      return { section: 'Candidates', current: 'Candidate Dossier' };
    }
    if (p === '/candidates') {
      return { section: 'Operations', current: 'Candidate Details' };
    }
    if (p === '/analytics') {
      return { section: 'Reporting', current: 'Analytics & Insights' };
    }
    if (p === '/templates') {
      return { section: 'Administration', current: 'Communication Templates' };
    }
    return { section: 'Portal', current: 'Management' };
  };

  const breadcrumb = getBreadcrumb();

  // Securely clear session state and redirect to login
  const handleLogoutConfirm = () => {
    try {
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_token');
      localStorage.setItem('auth_logged_out', 'true');
      sessionStorage.clear();
    } catch (err) {
      console.error('Error clearing session:', err);
    }

    setIsLogoutModalOpen(false);
    setIsDropdownOpen(false);
    navigate('/login');
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-[60px] w-full items-center justify-between border-b border-border bg-card/85 backdrop-blur-md px-4 sm:px-6 transition-all">
        {/* Left: Mobile Menu Toggle + Breadcrumbs */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-border text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden cursor-pointer transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4.5 w-4.5" />
          </button>

          {/* Dynamic Context Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs">
            <span className="font-medium text-muted-foreground">{breadcrumb.section}</span>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
            <span className="font-heading font-bold text-foreground bg-muted/80 px-2 py-0.5 rounded-md">
              {breadcrumb.current}
            </span>
          </nav>
        </div>

        {/* Right: Candidate Portal Link + Admin Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Candidate Portal Quick Link */}
          <a
            href="/apply"
            target="_blank"
            rel="noopener noreferrer"
            title="Open candidate onboarding flow in new tab"
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200/80 bg-blue-50/70 hover:bg-blue-100/70 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-all shadow-2xs hover:shadow-xs"
          >
            <span>Candidate Flow</span>
            <ExternalLink className="h-3.5 w-3.5 text-blue-500" />
          </a>

          {/* Admin User Profile Section with Dropdown */}
          <div className="relative pl-2.5 border-l border-slate-200/80" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              aria-expanded={isDropdownOpen}
              aria-haspopup="true"
              className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100/80 active:bg-slate-200/60 transition-colors cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-700 via-blue-600 to-amber-500 font-bold text-white text-xs shadow-sm shadow-blue-500/25 select-none ring-2 ring-amber-300/40 shrink-0">
                {userAvatar}
              </div>
              <div className="hidden xl:flex flex-col text-left">
                <span className="text-xs font-bold text-slate-900 leading-tight">{userName}</span>
                <span className="text-[10px] text-amber-600 font-semibold leading-tight">{userRole}</span>
              </div>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
                  isDropdownOpen ? 'rotate-180 text-slate-600' : ''
                }`}
              />
            </button>

            {/* Dropdown Menu */}
            {isDropdownOpen && (
              <div
                role="menu"
                aria-orientation="vertical"
                className="absolute right-0 top-full mt-2 w-52 sm:w-56 rounded-2xl bg-white border border-slate-200/90 shadow-xl shadow-slate-200/50 py-1.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150"
              >
                {/* Profile Summary in Dropdown */}
                <div className="px-3 py-2 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-blue-700 via-blue-600 to-amber-500 font-bold text-white text-[11px] shrink-0">
                      {userAvatar}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 leading-tight truncate">{userName}</p>
                      <p className="text-[10px] text-amber-600 font-semibold leading-tight">{userRole}</p>
                    </div>
                  </div>
                </div>

                {/* Logout Menu Option */}
                <div className="p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      setIsLogoutModalOpen(true);
                    }}
                    role="menuitem"
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer group"
                  >
                    <LogOut className="h-4 w-4 text-slate-400 group-hover:text-rose-600 transition-colors" />
                    <span className="font-semibold">Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Confirmation Dialog Modal */}
      <Modal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        maxWidth="sm"
        title="Are you sure you want to logout?"
        description="You will need to sign in again to access the recruiter administration portal."
        footer={
          <div className="flex items-center justify-end gap-2.5 w-full">
            <button
              type="button"
              onClick={() => setIsLogoutModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200/90 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleLogoutConfirm}
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 rounded-xl shadow-sm shadow-rose-600/30 transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        }
      >
        <div className="flex items-start gap-3 py-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-200/80">
            <AlertCircle className="h-4.5 w-4.5" />
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Ending your session will sign you out as{' '}
            <strong className="text-slate-900 font-semibold">{userName} ({userRole})</strong>.
          </p>
        </div>
      </Modal>
    </>
  );
};
