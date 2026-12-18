import { ChevronRight, PiggyBank, ReceiptText, UserRound, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Dashboard" };

const firstSteps = [
  { title: "Add your first expense", href: "/app/transactions", icon: Wallet },
  { title: "Set a monthly budget", href: "/app/dashboard/budgets", icon: PiggyBank },
  { title: "Create your first invoice", href: "/app/dashboard/invoices", icon: ReceiptText },
  { title: "Complete your profile", href: "/app/settings/profile", icon: UserRound },
];

export default function DashboardPage() {
  return (
    <section className="rounded-3xl bg-linear-to-r from-[#2b6cb0] to-[#6b46c1] p-8 text-white shadow-xl sm:p-10 xl:p-14">
      <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-xl">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Welcome to Spendify</h1>
          <p className="mt-3 text-white/90">
            Get your mind blown up by how easy and quick is to create beautiful invoices and
            spendings with Spendify.
          </p>
        </div>
        <nav aria-label="First steps" className="w-full lg:max-w-xs">
          <ul className="flex flex-col gap-2">
            {firstSteps.map((step) => (
              <li key={step.href}>
                <Link
                  href={step.href}
                  className="group flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 text-sm font-medium text-[#1a202c] shadow-sm transition-colors outline-none hover:bg-[#ebf8ff] focus-visible:ring-3 focus-visible:ring-white/60"
                >
                  <span className="flex size-8 items-center justify-center rounded-lg bg-[#ebf8ff] text-[#2b6cb0] group-hover:bg-white">
                    <step.icon className="size-4" />
                  </span>
                  {step.title}
                  <ChevronRight className="ml-auto size-4 text-[#4a5568] transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
