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
  inbox: "Inbox",
  transactions: "Transactions",
  documents: "Documents",
  reports: "Reports",
  budgets: "Budgets",
  schedules: "Schedules",
  invoices: "Invoices",
  settings: "Settings",
  profile: "Profile",
  preferences: "Preferences",
  category: "Categories",
};

/** Overview › Settings › Profile, built from the URL under /dashboard. */
export function AppBreadcrumb() {
  const segments = usePathname().split("/").filter(Boolean).slice(1); // drop "dashboard"
  const crumbs = [
    { href: "/dashboard", label: "Overview" },
    ...segments.map((segment, index) => ({
      href: `/dashboard/${segments.slice(0, index + 1).join("/")}`,
      label: labels[segment] ?? segment,
    })),
  ];

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <Fragment key={crumb.href}>
              {index > 0 && <BreadcrumbSeparator className={last ? undefined : "max-sm:hidden"} />}
              <BreadcrumbItem className={last ? "min-w-0" : "max-sm:hidden"}>
                {last ? (
                  <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={crumb.href} />}>{crumb.label}</BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
