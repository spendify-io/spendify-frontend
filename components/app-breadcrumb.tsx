"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const labels: Record<string, string> = {
  dashboard: "Dashboard",
  transactions: "Transactions",
  reports: "Reports",
  budgets: "Budgets",
  schedules: "Schedules",
  invoices: "Invoices",
  settings: "Settings",
  profile: "Profile",
  preferences: "Preferences",
  category: "Categories",
};

/** Dashboard › Reports, built from the URL under /app. */
export function AppBreadcrumb() {
  const segments = usePathname().split("/").filter(Boolean).slice(1); // drop "app"
  const crumbs = segments.map((segment, index) => ({
    href: `/app/${segments.slice(0, index + 1).join("/")}`,
    label: labels[segment] ?? segment,
  }));

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((crumb, index) => (
          <Fragment key={crumb.href}>
            {index > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {index === crumbs.length - 1 ? (
                <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink render={<Link href={crumb.href} />}>{crumb.label}</BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
