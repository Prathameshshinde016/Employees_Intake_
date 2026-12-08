import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export const ManagementLayout: React.FC = () => {
  const navigate = useNavigate();

  // Redirect to login if user has explicitly logged out
  useEffect(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('auth_logged_out') === 'true') {
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  // Desktop sidebar collapse state with localStorage persistence
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('employee_intake_sidebar_collapsed') === 'true';
    }
    return false;
  });

  // Mobile drawer open state
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);

  // Sync collapse state with localStorage
  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('employee_intake_sidebar_collapsed', String(next));
      }
      return next;
    });
  };

  // Auto-collapse on medium tablet viewports on initial mount
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024 && isMobileOpen) {
        setIsMobileOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isMobileOpen]);

  return (
    <div className="min-h-screen bg-background font-sans flex text-foreground antialiased selection:bg-secondary/20 selection:text-secondary">
      {/* 1. Left Navigation Sidebar */}
      <Sidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={handleToggleCollapse}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      {/* 2. Main Viewport Canvas (Adjusts margin based on sidebar state: 248px expanded / 68px collapsed) */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ease-in-out ${
          isCollapsed ? 'lg:pl-[68px]' : 'lg:pl-[248px]'
        }`}
      >
        {/* Top Header Bar */}
        <Topbar onOpenMobileSidebar={() => setIsMobileOpen(true)} />

        {/* Dynamic Route Content Canvas */}
        <main className="flex-1 w-full bg-background min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default ManagementLayout;
