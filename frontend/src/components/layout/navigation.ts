import {
  Activity,
  BadgeCheck,
  Banknote,
  Building2,
  ClipboardCheck,
  Compass,
  DatabaseBackup,
  FileClock,
  Globe,
  Inbox,
  Landmark,
  LayoutDashboard,
  ListChecks,
  ScrollText,
  Sprout,
  UserCircle,
  Users,
  Wallet,
  type LucideIcon,
  PartyPopper,
  ClipboardList,
  Vault,
} from 'lucide-react';
import type { Messages } from '@/i18n';
import type { ManagerQueues, Role } from '@/types/api';

type NavLabel = keyof Messages['appNav'];

export interface NavItem {
  to: string;
  /** Key into `messages.appNav`. */
  label: NavLabel;
  icon: LucideIcon;
  end?: boolean;
  /** Key of the manager queue counter to show as a badge. */
  badge?: keyof ManagerQueues;
}

export interface NavSection {
  title?: NavLabel;
  items: NavItem[];
}

const investor: NavSection[] = [
  {
    items: [
      { to: '/app', label: 'overview', icon: LayoutDashboard, end: true },
      { to: '/app/portfolio', label: 'portfolio', icon: Wallet },
      { to: '/app/earnings', label: 'earnings', icon: Sprout },
      { to: '/app/discover', label: 'discover', icon: Compass },
    ],
  },
  {
    title: 'accountSection',
    items: [
      { to: '/app/activity', label: 'activity', icon: ScrollText },
      { to: '/app/onboarding', label: 'investorProfile', icon: BadgeCheck },
      { to: '/account', label: 'profile', icon: UserCircle },
    ],
  },
];

const operations: NavSection[] = [
  {
    title: 'desk',
    items: [
      { to: '/manage', label: 'overview', icon: LayoutDashboard, end: true },
      { to: '/manage/analytics', label: 'analytics', icon: Activity },
      { to: '/manage/properties', label: 'offerings', icon: Building2 },
      { to: '/manage/subscriptions', label: 'subscriptions', icon: ClipboardCheck, badge: 'paymentsToVerify' },
      { to: '/manage/investors', label: 'investors', icon: Users, badge: 'newInvestors' },
      { to: '/manage/withdrawals', label: 'withdrawals', icon: Landmark, badge: 'withdrawalsToPay' },
      { to: '/manage/distributions', label: 'distributions', icon: Banknote },
      { to: '/manage/leads', label: 'leads', icon: Inbox, badge: 'newLeads' },
    ],
  },
];

const admin: NavSection[] = [
  {
    title: 'administration',
    items: [
      { to: '/admin', label: 'platform', icon: ListChecks, end: true },
      { to: '/admin/users', label: 'people', icon: Users },
      { to: '/admin/site', label: 'siteContent', icon: Globe },
      { to: '/admin/forms', label: 'forms', icon: ClipboardList },
      { to: '/admin/receiving-account', label: 'receivingAccount', icon: Vault },
      { to: '/admin/festivals', label: 'festivals', icon: PartyPopper },
      { to: '/admin/backups', label: 'backups', icon: DatabaseBackup },
      { to: '/admin/audit', label: 'auditTrail', icon: FileClock },
    ],
  },
  ...operations,
];

export function navigationFor(role: Role): NavSection[] {
  if (role === 'ADMIN') return admin;
  if (role === 'MANAGER') return operations;
  return investor;
}
