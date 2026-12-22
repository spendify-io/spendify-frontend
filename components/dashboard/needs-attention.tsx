"use client";

import { CircleCheck, Hand, PiggyBank, TriangleAlert, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useAgentChatContext, useAgentPanel } from "@/components/agent/agent-provider";
import { PresenceItem, PresenceList } from "@/components/motion/presence-list";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApprovalInbox } from "@/hooks/use-agent-chat";
import { useBudgets } from "@/hooks/use-ledger";
import type { BudgetStatus } from "@/lib/contracts/budgets";
import { formatDay, formatMagnitude, formatMoney } from "@/lib/format";

interface Notice {
  id: string;
  icon: LucideIcon;
  tone: "over" | "attention" | "info";
  title: string;
  description: string;
  action: { label: string; href: string } | { label: string; onClick: () => void };
}

const TONE_CLASS: Record<Notice["tone"], string> = {
  over: "bg-over/12 text-over",
  attention: "bg-attention/12 text-attention",
  info: "bg-primary/10 text-primary",
};

/** A budget earns a line once it is over, running ahead, or past its alert. */
function budgetNotice(budget: BudgetStatus): Notice | null {
  if (budget.state !== "ACTIVE") return null;
  const action = { label: "View budgets", href: "/dashboard/budgets" };
  const end = formatDay(budget.periodEnd);
  if (budget.pace === "OVER_BUDGET") {
    return {
      id: budget.id,
      icon: TriangleAlert,
      tone: "over",
      title: `${budget.name} is over budget`,
      description: `${formatMagnitude(budget.remaining, budget.currency)} over the ${formatMoney(budget.amount, budget.currency)} limit, with ${daysText(budget.daysLeft)} to go.`,
      action,
    };
  }
  if (budget.pace === "OVER_PACE") {
    return {
      id: budget.id,
      icon: TriangleAlert,
      tone: "attention",
      title: `${budget.name} is ahead of pace`,
      description: `At this rate it reaches ${formatMoney(budget.projectedSpend, budget.currency)} by ${end}, against ${formatMoney(budget.amount, budget.currency)}.`,
      action,
    };
  }
  if (budget.alert) {
    return {
      id: budget.id,
      icon: PiggyBank,
      tone: "attention",
      title: `${budget.name} reached ${budget.alertAtPct}%`,
      description: `${formatMoney(budget.remaining, budget.currency)} left until ${end}.`,
      action,
    };
  }
  return null;
}

function daysText(days: number): string {
  if (days === 0) return "no days";
  return days === 1 ? "1 day" : `${days} days`;
}

/**
 * Budgets that are over or running ahead, and assistant chats paused for an
 * approval. Nothing here is invented: an empty list says so.
 */
export function NeedsAttention() {
  const budgets = useBudgets();
  const inbox = useApprovalInbox();
  const chat = useAgentChatContext();
  const panel = useAgentPanel();

  const notices: Notice[] = [
    ...(inbox.data?.items ?? []).map(
      ({ thread, approvals }): Notice => ({
        id: thread.id,
        icon: Hand,
        tone: "info",
        title: "The assistant is waiting for your go-ahead",
        description: `${approvals.length === 1 ? "A change" : `${approvals.length} changes`} it proposed${
          thread.title ? ` in "${thread.title}"` : ""
        } ${approvals.length === 1 ? "needs" : "need"} your approval.`,
        action: {
          label: "Review",
          onClick: () => {
            void chat.openThread(thread.id);
            panel.setOpen(true);
          },
        },
      }),
    ),
    ...(budgets.data ?? []).flatMap((budget) => budgetNotice(budget) ?? []),
  ];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Needs attention</CardTitle>
      </CardHeader>
      <CardContent>
        {budgets.isPending ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : notices.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CircleCheck className="size-4 text-money-in" aria-hidden />
            Nothing needs a decision. Budgets are on pace.
          </p>
        ) : (
          <ul className="flex flex-col divide-y">
            <PresenceList>
              {notices.map((notice) => (
                <PresenceItem as="li" key={notice.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span
                    aria-hidden
                    className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${TONE_CLASS[notice.tone]}`}
                  >
                    <notice.icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{notice.title}</p>
                    <p className="text-sm text-muted-foreground">{notice.description}</p>
                  </div>
                  {"href" in notice.action ? (
                    <Link href={notice.action.href} className={buttonVariants({ variant: "outline", size: "sm" })}>
                      {notice.action.label}
                    </Link>
                  ) : (
                    <Button variant="outline" size="sm" onClick={notice.action.onClick}>
                      {notice.action.label}
                    </Button>
                  )}
                </PresenceItem>
              ))}
            </PresenceList>
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
