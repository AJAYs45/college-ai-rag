import {
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardList,
  FileStack,
  LayoutDashboard,
  MessageSquareWarning,
  Mic,
  Sparkles,
  User,
  Video,
  type LucideIcon,
} from 'lucide-react';

import { paths } from '@/routes/paths';
import type { UserRole } from '@/types/api';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Omitted means "every signed-in role". */
  roles?: UserRole[];
  /** Renders the live unread-notification count. */
  showUnreadBadge?: boolean;
  /** Short line used in the mobile drawer. */
  hint?: string;
}

export interface NavSection {
  id: string;
  /** Section heading; null renders the items without one. */
  label: string | null;
  items: NavItem[];
}

/**
 * The 13 destinations, grouped. Role gating mirrors the backend dependencies
 * exactly — e.g. `GET /api/v1/analytics/dashboard` is wrapped in
 * `require_role(UserRole.ADMIN)`, so the link is admin-only rather than being
 * shown and then failing with a 403.
 */
export const navSections: NavSection[] = [
  {
    id: 'overview',
    label: null,
    items: [
      {
        to: paths.dashboard,
        label: 'Dashboard',
        icon: LayoutDashboard,
        hint: 'Your day at a glance',
      },
      {
        to: paths.assistant,
        label: 'AI Assistant',
        icon: Sparkles,
        hint: 'Ask anything about college',
      },
    ],
  },
  {
    id: 'academics',
    label: 'Academics',
    items: [
      { to: paths.lectures, label: 'Lectures', icon: Video, hint: 'Recorded sessions' },
      {
        to: paths.assignments,
        label: 'Assignments',
        icon: ClipboardList,
        hint: 'Generated question sets',
      },
      { to: paths.quizzes, label: 'Quizzes', icon: BookOpen, hint: 'Practice and score' },
      { to: paths.viva, label: 'Viva Prep', icon: Mic, hint: 'Oral exam drills' },
    ],
  },
  {
    id: 'campus',
    label: 'Campus',
    items: [
      {
        to: paths.placements,
        label: 'Placements',
        icon: Briefcase,
        hint: 'Jobs, internships, scholarships',
      },
      { to: paths.hostel, label: 'Hostel', icon: Building2, hint: 'Rules and facilities' },
      {
        to: paths.grievances,
        label: 'Grievances',
        icon: MessageSquareWarning,
        hint: 'Raise and track issues',
      },
    ],
  },
  {
    id: 'knowledge',
    label: 'Knowledge',
    items: [
      {
        to: paths.documents,
        label: 'Knowledge Base',
        icon: FileStack,
        hint: 'Documents the AI reads',
      },
      {
        to: paths.analytics,
        label: 'Analytics',
        icon: BarChart3,
        roles: ['admin'], // backend: require_role(UserRole.ADMIN)
        hint: 'System-wide RAG usage',
      },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    items: [
      {
        to: paths.notifications,
        label: 'Notifications',
        icon: Bell,
        showUnreadBadge: true,
        hint: 'Alerts and reminders',
      },
      { to: paths.profile, label: 'Profile', icon: User, hint: 'Your account details' },
    ],
  },
];

/** Filters the tree down to what a given role is allowed to see. */
export function visibleSections(role: UserRole | null): NavSection[] {
  return navSections
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) => !item.roles || (role !== null && item.roles.includes(role)),
      ),
    }))
    .filter((section) => section.items.length > 0);
}

/** The four destinations promoted to the mobile bottom bar. */
export const mobileNavItems: NavItem[] = [
  { to: paths.dashboard, label: 'Home', icon: LayoutDashboard },
  { to: paths.assistant, label: 'Assistant', icon: Sparkles },
  { to: paths.quizzes, label: 'Quizzes', icon: BookOpen },
  { to: paths.notifications, label: 'Alerts', icon: Bell, showUnreadBadge: true },
];
