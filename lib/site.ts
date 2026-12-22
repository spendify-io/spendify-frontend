import {
  ArrowLeftRight,
  CalendarClock,
  ChartSpline,
  FileText,
  FileUp,
  House,
  Inbox,
  PiggyBank,
  Settings,
  SlidersHorizontal,
  Tags,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export const site = {
  name: "Spendify",
  description:
    "Tell Spendify what you spent, in plain words. It records and files the expense, keeps your budgets honest, and asks before it changes anything in bulk.",
  tagline: "Autonomous finance for modern builders.",
  repoUrl: "https://github.com/ayushsoni1010/spendify",
} as const;

export type NavLink = { title: string; href: string };

/** Links in the marketing header and its mobile sheet. */
export const headerLinks: NavLink[] = [
  { title: "Features", href: "/#features" },
  { title: "Pricing", href: "/#pricing" },
  { title: "Open Source", href: "/opensource" },
  { title: "Sponsor", href: "/sponsor" },
  { title: "About Us", href: "/about" },
];

/** The footer's Product column. */
export const footerProductLinks: NavLink[] = [
  { title: "Features", href: "/#features" },
  { title: "Pricing", href: "/#pricing" },
  { title: "Brand Assets", href: "/brand-assets" },
  { title: "Open Source", href: "/opensource" },
  { title: "Sponsor", href: "/sponsor" },
  { title: "About Us", href: "/about" },
];

export const footerSupportLinks: NavLink[] = [
  { title: "Help Center", href: "/help" },
];

export type AppNavLink = NavLink & { icon: LucideIcon };

/** The product sidebar. Overview matches only itself; the rest match subpaths. */
export const appNav: AppNavLink[] = [
  { title: "Overview", href: "/dashboard", icon: House },
  { title: "Inbox", href: "/dashboard/inbox", icon: Inbox },
  { title: "Transactions", href: "/dashboard/transactions", icon: ArrowLeftRight },
  { title: "Documents", href: "/dashboard/documents", icon: FileUp },
  { title: "Budgets", href: "/dashboard/budgets", icon: PiggyBank },
  { title: "Schedules", href: "/dashboard/schedules", icon: CalendarClock },
  { title: "Invoices", href: "/dashboard/invoices", icon: FileText },
  { title: "Reports", href: "/dashboard/reports", icon: ChartSpline },
];

/** Settings pages, for the command menu and the breadcrumb. */
export const settingsNav: AppNavLink[] = [
  { title: "Settings", href: "/dashboard/settings", icon: Settings },
  { title: "Profile", href: "/dashboard/settings/profile", icon: UserRound },
  { title: "Preferences", href: "/dashboard/settings/preferences", icon: SlidersHorizontal },
  { title: "Categories", href: "/dashboard/settings/category", icon: Tags },
];

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
