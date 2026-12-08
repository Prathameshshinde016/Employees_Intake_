import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { publicApplicationService } from '@/services/publicApplicationService';
import { clearAllCandidateFormData } from '@/utils/candidateFormStore';
import { ApplicationInactive } from '@/pages/ApplicationInactive';

/**
 * CandidateSessionEntry:
 * Authoritative entry point for QR Code scanning and direct registration links.
 * 
 * Flow:
 * 1. Candidate scans QR code -> lands on /apply/:token
 * 2. Checks campaign status server-side in MySQL:
 *    - If INACTIVE: displays Application Link Inactive page immediately.
 *    - If ACTIVE: creates an independent, isolated candidate session token.
 * 3. Clears previous candidate's temporary client storage (sessionStorage).
 * 4. Directly opens Step 1 – Personal Identity with a fresh, blank form.
 * 5. Guarantees previously submitted candidates' details or success pages are NEVER shown.
 */
export const CandidateSessionEntry: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [isInactive, setIsInactive] = useState(false);
  const [inactiveMessage, setInactiveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const initializeCandidateSession = async () => {
      if (!token) {
        setIsLoading(false);
        setErrorMessage('No recruitment drive token provided.');
        return;
      }

      setIsLoading(true);
      setIsInactive(false);
      setErrorMessage(null);

      try {
        const session = await publicApplicationService.resolveSession(token);

        if (!isMounted) return;

        // If this exact token is an already submitted single-use session, show its success page
        if (session.status === 'submitted' && !session.is_new_session) {
          navigate(`/apply/${session.active_token}/success`, {
            replace: true,
            state: {
              reference_number: session.reference_number,
              submitted_at: session.submitted_at,
              campaign_title: session.campaign_title,
              parent_token: session.parent_token,
            },
          });
          return;
        }

        // Fresh registration session: clear any previous candidate's temporary storage
        clearAllCandidateFormData();

        // Directly navigate to Step 1 – Personal Identity with fresh blank form
        const targetToken = session.active_token || token;
        navigate(`/apply/${targetToken}/step-1`, { replace: true });
      } catch (err: any) {
        if (!isMounted) return;

        const errorStatus = err?.response?.status;
        const errorDetail = err?.response?.data?.detail;
        const detailStr = typeof errorDetail === 'string' ? errorDetail.toLowerCase() : '';

        if (
          errorStatus === 403 ||
          errorStatus === 410 ||
          detailStr.includes('inactive') ||
          detailStr.includes('disabled')
        ) {
          if (typeof errorDetail === 'string' && errorDetail.trim()) {
            setInactiveMessage(errorDetail);
          }
          setIsInactive(true);
        } else {
          const msg =
            (typeof errorDetail === 'string' ? errorDetail : null) ||
            err?.message ||
            'Unable to initialize candidate registration. Please verify the application link.';
          setErrorMessage(msg);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initializeCandidateSession();

    return () => {
      isMounted = false;
    };
  }, [token, navigate]);

  if (isInactive) {
    return <ApplicationInactive token={token} message={inactiveMessage} />;
  }

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-slate-600 bg-white p-8 rounded-3xl shadow-sm border border-slate-200/80 max-w-sm text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-800">Starting Candidate Registration</h3>
            <p className="text-xs text-slate-500">Initializing your private, secure registration session...</p>
          </div>
        </div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-900 shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-rose-950">Application Link Unavailable</h2>
          <p className="text-xs text-rose-800 leading-relaxed font-medium">{errorMessage}</p>
          <div className="pt-2 flex items-center justify-center">
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-rose-300 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 transition-colors cursor-pointer shadow-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
export default CandidateSessionEntry;
