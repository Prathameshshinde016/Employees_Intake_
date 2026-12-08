import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Loader2,
  AlertCircle,
  RefreshCw,
  Search,
  Briefcase,
  ArrowRight,
  Sparkles,
  Building2,
} from 'lucide-react';
import {
  publicApplicationService,
  PublicCampaignItem,
} from '@/services/publicApplicationService';

export const ApplyLanding: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');

  const {
    data: campaigns,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<PublicCampaignItem[]>({
    queryKey: ['public-campaigns'],
    queryFn: publicApplicationService.getActiveCampaigns,
  });

  const activeCampaigns = campaigns || [];

  const filteredCampaigns = activeCampaigns.filter((c) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      (c.purpose && c.purpose.toLowerCase().includes(q)) ||
      (c.description && c.description.toLowerCase().includes(q))
    );
  });

  const handleSelectCampaign = (campaign: PublicCampaignItem) => {
    if (campaign?.token) {
      navigate(`/apply/${campaign.token}`);
    }
  };

  return (
    <div className="min-h-[85vh] bg-slate-50/60 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Hero & Campaign Selection Banner */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 border border-blue-200/80 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            <span>Official Candidate Intake • Active Recruitment Drives</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Select Recruitment Campaign
          </h1>
          <p className="text-sm text-slate-500 max-w-xl mx-auto">
            Choose your official recruitment drive below to begin your candidate onboarding and verification form.
          </p>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 shadow-2xs mb-4">
              <Loader2 className="h-7 w-7 animate-spin" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              Loading Active Recruitment Drives...
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              उपलब्ध भर्ती अभियान लोड हो रहे हैं...
            </p>
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-8 text-center space-y-4 shadow-xs">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-rose-900">
                Connection Error
              </h2>
              <p className="text-xs text-rose-700 mt-1">
                {(error as any)?.response?.data?.detail ||
                  (error as any)?.message ||
                  'Failed to fetch available campaigns from the database. Please check your connection.'}
              </p>
            </div>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-500 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry / पुनः प्रयास करें</span>
            </button>
          </div>
        )}

        {/* Loaded Content */}
        {!isLoading && !isError && (
          <div className="space-y-4">
            {/* Search Bar & Stats */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by drive name or location..."
                  className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 focus:outline-hidden transition-colors text-slate-800 placeholder:text-slate-400"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 self-end sm:self-center">
                <span className="font-semibold text-slate-700">
                  {filteredCampaigns.length}
                </span>{' '}
                {filteredCampaigns.length === 1 ? 'campaign available' : 'campaigns available'}
              </div>
            </div>

            {/* Campaign Cards Grid */}
            {filteredCampaigns.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredCampaigns.map((camp) => (
                  <div
                    key={camp.id}
                    onClick={() => handleSelectCampaign(camp)}
                    className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-400 hover:shadow-md transition-all duration-200 cursor-pointer"
                  >
                    <div className="space-y-3">
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 border border-blue-200/80">
                          <Building2 className="h-3 w-3 text-blue-600" />
                          <span>{camp.purpose || 'Recruitment Drive'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                          </span>
                          Active Drive
                        </span>
                      </div>

                      {/* Title & Description */}
                      <div>
                        <h2 className="text-sm font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                          {camp.title}
                        </h2>
                        {camp.description && camp.description !== camp.title && (
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                            {camp.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Card Footer: Metadata & Apply Button */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Briefcase className="h-3.5 w-3.5" />
                        <span>Campaign ID #{camp.id}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectCampaign(camp);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-blue-500 transition-colors group-hover:translate-x-0.5 duration-150 cursor-pointer"
                      >
                        <span>Apply Now</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-xs">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-3">
                  <Briefcase className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  {searchTerm.trim()
                    ? 'No matching campaigns found'
                    : 'No active recruitment campaigns currently open'}
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  {searchTerm.trim()
                    ? `No drives match "${searchTerm}". Please try clearing your search.`
                    : 'Please contact your recruitment team or scan the QR code at your intake center.'}
                </p>
                {searchTerm.trim() && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="mt-4 text-xs font-semibold text-blue-600 hover:text-blue-700 underline"
                  >
                    Clear Search Filter
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
