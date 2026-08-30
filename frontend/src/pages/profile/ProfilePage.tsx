import { motion } from 'framer-motion';
import {
  BadgeCheck,
  Building2,
  Clock,
  GraduationCap,
  Info,
  LogOut,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { staggerContainer, staggerItem } from '@/animations/variants';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { ROLE_LABEL, ROLE_TONE } from '@/utils/labels';
import { clearChatSessions } from '@/utils/chatSessions';
import { formatDateTime } from '@/utils/format';
import { lectureIndex, vivaIndex } from '@/utils/localIndex';
import { getToken, getTokenExpiry } from '@/utils/storage';

interface DetailRow {
  icon: typeof Mail;
  label: string;
  value: string;
  hint?: string;
}

export function ProfilePage() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  const [isSignOutOpen, setIsSignOutOpen] = useState(false);
  const [isClearOpen, setIsClearOpen] = useState(false);

  /*
   * Read straight from the stored JWT. The backend issues a 24-hour token
   * (ACCESS_TOKEN_EXPIRE_MINUTES = 1440) and exposes no refresh endpoint, so
   * showing the real expiry is more useful than implying an indefinite session.
   */
  const expiresAt = useMemo(() => {
    const token = getToken();
    if (!token) return null;
    const expiry = getTokenExpiry(token);
    return expiry === null ? null : new Date(expiry).toISOString();
  }, []);

  const rows: DetailRow[] = user
    ? [
        { icon: UserIcon, label: 'Full name', value: user.full_name },
        { icon: Mail, label: 'Email', value: user.email },
        {
          icon: ShieldCheck,
          label: 'Role',
          value: ROLE_LABEL[user.role],
          hint: 'Set by your college — it decides which modules you can open.',
        },
        {
          icon: Building2,
          label: 'Department',
          value: user.department ?? 'Not set',
        },
        {
          icon: GraduationCap,
          label: 'Semester',
          value: user.semester ?? 'Not set',
        },
      ]
    : [];

  const handleClearLocalData = () => {
    clearChatSessions();
    vivaIndex.clear();
    lectureIndex.clear();
    setIsClearOpen(false);
    toast.success('Local lists cleared', {
      description:
        'Nothing was deleted on the server — your chat history and generated sets are still there.',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Your account as the backend sees it, plus the preferences this browser remembers."
        icon={<UserIcon className="h-5 w-5" aria-hidden />}
      />

      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="grid gap-5 lg:grid-cols-3"
      >
        {/* --------------------------- identity card -------------------------- */}
        <motion.div variants={staggerItem} className="lg:col-span-2">
          <Card padding="lg">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <Avatar name={user?.full_name} size="xl" status="online" />
              <div className="min-w-0">
                <h2 className="t-heading truncate">{user?.full_name ?? '—'}</h2>
                <p className="t-body mt-1 truncate text-ink-muted">
                  {user?.email ?? '—'}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {user ? (
                    <Badge tone={ROLE_TONE[user.role]} icon={<BadgeCheck className="h-3 w-3" aria-hidden />}>
                      {ROLE_LABEL[user.role]}
                    </Badge>
                  ) : null}
                  {user?.department ? <Badge>{user.department}</Badge> : null}
                  {user?.semester ? <Badge>Semester {user.semester}</Badge> : null}
                </div>
              </div>
            </div>

            <dl className="mt-7 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
              {rows.map((row) => (
                <div key={row.label} className="bg-surface p-4">
                  <dt className="flex items-center gap-2 text-[12px] font-medium uppercase tracking-wide text-ink-faint">
                    <row.icon className="h-3.5 w-3.5" aria-hidden />
                    {row.label}
                  </dt>
                  <dd className="mt-1.5 break-words text-[14.5px] font-medium text-ink">
                    {row.value}
                  </dd>
                  {row.hint ? (
                    <dd className="mt-1 text-[12px] leading-relaxed text-ink-faint">
                      {row.hint}
                    </dd>
                  ) : null}
                </div>
              ))}
            </dl>

            {/*
              Honest scope note: the backend exposes GET /api/v1/auth/me only —
              there is no PATCH/PUT for the profile and no password-change route.
            */}
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 p-4">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
              <p className="text-[13px] leading-relaxed text-ink-muted">
                <span className="font-semibold text-ink">Read-only.</span> The API
                offers no profile-update or password-change endpoint, so these
                details can only be changed by your college administrator. Nothing
                here is editable rather than pretending to save.
              </p>
            </div>
          </Card>
        </motion.div>

        {/* ------------------------- session + prefs -------------------------- */}
        <motion.div variants={staggerItem} className="space-y-5">
          <Card padding="lg">
            <h3 className="t-heading mb-4 text-[16px]">Session</h3>

            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-500/[0.1] text-brand-500">
                <Clock className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-ink">Signed in until</p>
                <p className="mt-0.5 text-[13px] text-ink-muted">
                  {expiresAt ? formatDateTime(expiresAt) : 'Unknown'}
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-ink-faint">
                  Access tokens last 24 hours and cannot be refreshed, so you'll
                  be asked to sign in again after that.
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              fullWidth
              className="mt-5"
              leftIcon={<LogOut className="h-4 w-4" aria-hidden />}
              onClick={() => setIsSignOutOpen(true)}
            >
              Sign out
            </Button>
          </Card>

          <Card padding="lg">
            <h3 className="t-heading mb-1 text-[16px]">Preferences</h3>
            <p className="mb-4 text-[12.5px] text-ink-faint">
              Stored in this browser — the API keeps no user settings.
            </p>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-elevated/50 px-4 py-3 text-left transition-colors hover:border-brand-400/50"
            >
              <span className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-500/[0.1] text-accent-500">
                  {theme === 'dark' ? (
                    <Moon className="h-4 w-4" aria-hidden />
                  ) : (
                    <Sun className="h-4 w-4" aria-hidden />
                  )}
                </span>
                <span>
                  <span className="block text-[13.5px] font-medium text-ink">
                    Appearance
                  </span>
                  <span className="block text-[12px] text-ink-faint">
                    {theme === 'dark' ? 'Dark' : 'Light'}
                  </span>
                </span>
              </span>
              <Badge tone="neutral">Switch</Badge>
            </button>

            <button
              type="button"
              onClick={() => setIsClearOpen(true)}
              className="mt-3 flex w-full items-center gap-3 rounded-xl border border-line bg-elevated/50 px-4 py-3 text-left transition-colors hover:border-danger-500/40"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-danger-500/[0.08] text-danger-500">
                <Trash2 className="h-4 w-4" aria-hidden />
              </span>
              <span>
                <span className="block text-[13.5px] font-medium text-ink">
                  Clear local lists
                </span>
                <span className="block text-[12px] leading-relaxed text-ink-faint">
                  Conversation, viva and lecture shortcuts kept on this device
                </span>
              </span>
            </button>
          </Card>
        </motion.div>
      </motion.div>

      {/* ------------------------------ dialogs ------------------------------ */}
      <Modal
        isOpen={isSignOutOpen}
        onClose={() => setIsSignOutOpen(false)}
        size="sm"
        title="Sign out?"
        description="Your token is discarded from this browser immediately."
        closeOnBackdrop={false}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setIsSignOutOpen(false)}>
              Stay signed in
            </Button>
            <Button variant="danger" onClick={signOut} leftIcon={<LogOut className="h-4 w-4" aria-hidden />}>
              Sign out
            </Button>
          </div>
        }
      >
        <p className="t-body text-ink-muted">
          The backend has no logout endpoint — tokens are stateless and simply
          expire — so signing out clears the token locally and wipes cached data
          from this device.
        </p>
      </Modal>

      <Modal
        isOpen={isClearOpen}
        onClose={() => setIsClearOpen(false)}
        size="sm"
        title="Clear local lists?"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setIsClearOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleClearLocalData}>
              Clear
            </Button>
          </div>
        }
      >
        <p className="t-body text-ink-muted">
          This removes the conversation list, viva sets and lecture shortcuts that
          this browser remembers. Nothing is deleted on the server: your chat
          history stays available under "Recent questions", and generated sets can
          still be opened by their link.
        </p>
      </Modal>
    </div>
  );
}
