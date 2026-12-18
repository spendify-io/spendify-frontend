import {
  ArrowLeftRight,
  CalendarClock,
  ChartSpline,
  FileText,
  House,
  PiggyBank,
  type LucideIcon,
} from "lucide-react";

export const site = {
  name: "Spendify",
  description:
    "Spendify is the most intuitive, affordable, and smart way to automate your freelancer business and focus on what really matters.",
  tagline: "Just wow your expenses with amazing invoices.",
  repoUrl: "https://github.com/ayushsoni1010/spendify",
  starBadgeUrl:
    "https://img.shields.io/github/stars/ayushsoni1010/spendify.svg?style=social&label=Star",
} as const;

export type NavLink = { title: string; href: string };

/** Links in the marketing header and its mobile sheet. */
export const headerLinks: NavLink[] = [
  { title: "Features", href: "/features" },
  { title: "Open Source", href: "/opensource" },
  { title: "Sponsor", href: "/sponsor" },
  { title: "About Us", href: "/about" },
];

/** The footer's Product column. */
export const footerProductLinks: NavLink[] = [
  { title: "Features", href: "/features" },
  { title: "Brand Assets", href: "/brand-assets" },
  { title: "Open Source", href: "/opensource" },
  { title: "Sponsor", href: "/sponsor" },
  { title: "About Us", href: "/about" },
];

export const footerSupportLinks: NavLink[] = [
  { title: "Help Center", href: "/help" },
];

export type AppNavLink = NavLink & { icon: LucideIcon };

/** The product sidebar. Home matches only itself; the rest match subpaths. */
export const appNav: AppNavLink[] = [
  { title: "Home", href: "/app/dashboard", icon: House },
  { title: "Transactions", href: "/app/transactions", icon: ArrowLeftRight },
  { title: "Reports", href: "/app/dashboard/reports", icon: ChartSpline },
  { title: "Budgets", href: "/app/dashboard/budgets", icon: PiggyBank },
  { title: "Schedules", href: "/app/dashboard/schedules", icon: CalendarClock },
  { title: "Invoices", href: "/app/dashboard/invoices", icon: FileText },
];

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/app/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
