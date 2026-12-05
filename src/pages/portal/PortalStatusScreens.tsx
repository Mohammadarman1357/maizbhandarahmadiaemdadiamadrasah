import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, LogOut, ShieldAlert, XCircle } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import type { AuthUser } from '../../types';
import { getDashboardPathForRole } from './PortalTypes';

export function PendingApprovalScreen({ user }: { user: AuthUser }) {
  const { logout, publicData } = useAppContext();
  const phone = publicData?.settings?.phone || '01816-035590';
  const instName = publicData?.settings?.institutionName?.en || 'Maizbhandar Ahmadia Emdadia Madrasah';

  return (
    <div className="min-h-screen bg-[var(--theme-canvas)] text-[var(--theme-text)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-[var(--theme-surface)] border border-[var(--theme-border)] border-t-4 border-t-[var(--theme-accent)] p-8 space-y-6 card-radius shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-amber-100 text-amber-800 btn-radius">
              Status: Pending Approval
            </span>
            <h1 className="font-editorial text-2xl font-bold text-[var(--theme-primary)]">
              Account Waiting for Administrative Approval
            </h1>
            <p className="text-xs text-[var(--theme-muted)]">{instName}</p>
          </div>
        </div>

        <div className="p-4 bg-[var(--theme-canvas)] border border-[var(--theme-border)] space-y-2 text-sm card-radius">
          <div>
            <span className="text-xs text-[var(--theme-muted)]">Applicant Name: </span>
            <span className="font-semibold">{user.name}</span>
          </div>
          <div>
            <span className="text-xs text-[var(--theme-muted)]">Email: </span>
            <span className="tabular-nums-mono text-xs">{user.email}</span>
          </div>
          <div>
            <span className="text-xs text-[var(--theme-muted)]">Requested Portal Role: </span>
            <span className="uppercase text-xs font-semibold text-[var(--theme-primary)]">
              {user.role.replace('_', ' ')}
            </span>
          </div>
        </div>

        <p className="text-sm text-[var(--theme-muted)] leading-relaxed">
          আপনার অ্যাকাউন্টটি বর্তমানে প্রশাসনিক অনুমোদনের অপেক্ষায় রয়েছে। অনুমোদন সম্পন্ন না হওয়া পর্যন্ত পোর্টাল ড্যাশবোর্ড অ্যাক্সেস করা যাবে না।
          <br />
          <span className="block mt-2">
            Your account has been registered and is currently awaiting review by the Super Admin or authorized madrasah administrator. For urgent verification, contact the office at{' '}
            <span className="tabular-nums-mono font-semibold text-[var(--theme-primary)]">{phone}</span>.
          </span>
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--theme-border)]">
          <Link
            to="/bn"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-primary)] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--theme-border)] hover:border-[var(--theme-primary)] text-xs font-semibold cursor-pointer btn-radius"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function RejectedAccountScreen({ user }: { user: AuthUser }) {
  const { logout, publicData } = useAppContext();
  const phone = publicData?.settings?.phone || '01816-035590';

  return (
    <div className="min-h-screen bg-[var(--theme-canvas)] text-[var(--theme-text)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-[var(--theme-surface)] border border-red-200 border-t-4 border-t-red-600 p-8 space-y-6 card-radius shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-700 shrink-0">
            <XCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-red-100 text-red-800 btn-radius">
              Status: {user.status === 'rejected' ? 'Application Declined' : 'Inactive'}
            </span>
            <h1 className="font-editorial text-2xl font-bold text-red-900">
              Portal Access Not Approved
            </h1>
          </div>
        </div>

        <div className="p-4 bg-[var(--theme-canvas)] border border-[var(--theme-border)] space-y-2 text-sm card-radius">
          <div>
            <span className="text-xs text-[var(--theme-muted)]">Account: </span>
            <span className="font-semibold">{user.name}</span> ({user.email})
          </div>
          {user.rejectionReason && (
            <div className="text-xs text-red-800 pt-1">
              <strong>Administrative Note:</strong> {user.rejectionReason}
            </div>
          )}
        </div>

        <p className="text-sm text-[var(--theme-muted)] leading-relaxed">
          This account is not permitted to access protected institutional resources. Please contact the Madrasah Administration Office ({phone}) if you believe this is an error.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--theme-border)]">
          <Link
            to="/bn"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-primary)] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--theme-border)] text-xs font-semibold cursor-pointer btn-radius"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function AccessDeniedScreen({
  user,
  requiredSection,
}: {
  user: AuthUser;
  requiredSection: string;
}) {
  const { logout } = useAppContext();
  const homeDashboard = getDashboardPathForRole(user.role);

  return (
    <div className="min-h-screen bg-[var(--theme-canvas)] text-[var(--theme-text)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-[var(--theme-surface)] border border-[var(--theme-border)] border-t-4 border-t-[var(--theme-highlight)] p-8 space-y-6 card-radius shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-700 shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-red-100 text-red-800 btn-radius">
              403 · Access Denied
            </span>
            <h1 className="font-editorial text-2xl font-bold text-[var(--theme-primary)]">
              Insufficient Portal Permissions
            </h1>
          </div>
        </div>

        <p className="text-sm text-[var(--theme-muted)] leading-relaxed">
          You are signed in as <strong>{user.name}</strong> with the{' '}
          <span className="uppercase font-semibold text-[var(--theme-primary)]">{user.role.replace('_', ' ')}</span>{' '}
          role, which does not have authorization to view <strong>{requiredSection}</strong>.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--theme-border)]">
          <Link
            to={homeDashboard}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--theme-primary)] text-white text-xs font-semibold btn-radius"
          >
            <span>Go to My Dashboard</span>
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--theme-border)] text-xs font-semibold cursor-pointer btn-radius"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
