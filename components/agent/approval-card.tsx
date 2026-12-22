"use client";

import { Ban, Check, Clock, PencilLine } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useCategories } from "@/hooks/use-ledger";
import { signedMoney, transactionName } from "@/lib/agent/tool-labels";
import type {
  Approval,
  ApprovalDecision,
  BudgetTerms,
  Preview,
  RiskTier,
} from "@/lib/contracts/agent";
import { formatDay, formatMoney } from "@/lib/format";
import { ApprovalEdit, canEdit } from "./approval-edit";
import { DocumentImportCard } from "./document-import-card";

export const RISK_LABELS: Record<RiskTier, string> = {
  READ: "Read only",
  WRITE: "Change",
  BULK: "Bulk change",
  DESTRUCTIVE: "Delete",
  EXTERNAL: "Sends data out",
};

// Not imported from the budget dialog, which would pull its form into every page.
const PERIOD_LABELS: Record<BudgetTerms["period"], string> = {
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  YEARLY: "Yearly",
};

type Diff = Extract<Preview, { kind: "transactions_diff" }>;

function TransactionsDiff({ preview }: { preview: Diff }) {
  const more = preview.count - preview.rows.length;
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y rounded-lg border">
        {preview.rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-0.5 px-3 py-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate font-medium">{transactionName(row)}</span>
              <span className="shrink-0 tabular">{signedMoney(row)}</span>
            </div>
            <div className="flex min-w-0 gap-1.5 text-xs text-muted-foreground">
              <span className="shrink-0">{formatDay(row.occurredOn)}</span>
              {preview.change === "recategorize" && (
                <span className="min-w-0 truncate">
                  {row.from ?? "Uncategorized"} → <span className="text-foreground">{row.to ?? "Uncategorized"}</span>
                </span>
              )}
            </div>
          </li>
        ))}
        {more > 0 && (
          <li className="px-3 py-2 text-xs text-muted-foreground">
            {more} more like these
          </li>
        )}
      </ul>
      {preview.totals.length > 0 && (
        <p className="flex justify-between gap-3 text-sm">
          <span className="text-muted-foreground">
            {preview.count === 1 ? "Amount" : `Total of ${preview.count}`}
          </span>
          <span className="font-medium tabular">
            {preview.totals.map((t) => formatMoney(t.amount, t.currency)).join(" + ")}
          </span>
        </p>
      )}
      {preview.skipped > 0 && (
        <p className="text-xs text-muted-foreground">
          {preview.skipped} other matching transaction{preview.skipped === 1 ? "" : "s"} stay
          {preview.skipped === 1 ? "s" : ""} as they are, because their type doesn&apos;t fit the category.
        </p>
      )}
    </div>
  );
}

function budgetFields(terms: BudgetTerms): [string, string][] {
  return [
    ["Name", terms.name],
    ["Category", terms.category ?? "All expenses"],
    ["Limit", formatMoney(terms.amount, terms.currency)],
    ["Period", PERIOD_LABELS[terms.period]],
    ["Starts", formatDay(terms.startsOn)],
    ["Ends", terms.endsOn ? formatDay(terms.endsOn) : "No end date"],
    ["Alert at", `${terms.alertAtPct}% spent`],
  ];
}

interface FieldRow {
  label: string;
  before: string | null;
  after: string | null;
}

function FieldTable({ rows }: { rows: FieldRow[] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
      {rows.map((row) => {
        const changed = row.before !== null && row.before !== row.after;
        return (
          <div key={row.label} className="contents">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="min-w-0 wrap-break-word">
              {changed && (
                <>
                  <span className="text-muted-foreground line-through">{row.before}</span>{" "}
                </>
              )}
              <span className={changed ? "font-medium" : undefined}>{row.after ?? "None"}</span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function PreviewBody({ preview }: { preview: Preview }) {
  switch (preview.kind) {
    case "transactions_diff":
      return <TransactionsDiff preview={preview} />;
    case "budget_change": {
      const before = preview.before ? new Map(budgetFields(preview.before)) : null;
      return (
        <FieldTable
          rows={budgetFields(preview.after).map(([label, after]) => ({
            label,
            before: before?.get(label) ?? null,
            after,
          }))}
        />
      );
    }
    case "record_change":
      return <FieldTable rows={preview.fields} />;
    case "document_import":
      // Drawn by DocumentImportCard.
      return null;
  }
}

function summaryOf(preview: Preview): string | null {
  return preview.kind === "budget_change" ? null : preview.summary;
}

const CHOICE_TEXT: Record<ApprovalDecision["type"], string> = {
  approve: "Approved",
  edit: "Approved with your changes",
  reject: "Rejected",
};

interface ApprovalCardProps {
  approval: Approval;
  /** A choice made here but not sent yet, while other actions wait too. */
  choice: ApprovalDecision | undefined;
  /** How many actions are waiting together, this one included. */
  waitingCount: number;
  busy: boolean;
  onChoose: (decision: ApprovalDecision | undefined) => void;
}

/** What the assistant wants to change, for the user to approve or reject. */
export function ApprovalCard({ approval, choice, waitingCount, busy, onChoose }: ApprovalCardProps) {
  const [rejecting, setRejecting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [reason, setReason] = useState("");
  const { preview } = approval;
  const pending = approval.status === "PENDING";
  const summary = summaryOf(preview);
  const others = waitingCount - 1;

  if (preview.kind === "document_import") {
    return <DocumentImportCard approval={approval} preview={preview} busy={busy} onChoose={onChoose} />;
  }

  return (
    <Card size="sm" className={pending ? "ring-attention/45" : "opacity-80"}>
      <CardHeader>
        <CardTitle>{preview.title}</CardTitle>
        {summary && <CardDescription>{summary}</CardDescription>}
        <CardAction>
          <Badge variant={approval.risk === "DESTRUCTIVE" ? "destructive" : "secondary"}>
            {RISK_LABELS[approval.risk]}
          </Badge>
        </CardAction>
      </CardHeader>
      {pending && (
        <CardContent className="flex flex-col gap-4">
          {/* A budget form shows every term itself; a list of rows stays above its picker. */}
          {!(editing && preview.kind === "budget_change") && <PreviewBody preview={preview} />}
          {editing && !choice && (
            <ApprovalEdit
              approval={approval}
              busy={busy}
              onCancel={() => setEditing(false)}
              onSave={(args) => {
                setEditing(false);
                onChoose({ type: "edit", args });
              }}
            />
          )}
        </CardContent>
      )}
      {/* While editing, the form carries its own buttons. */}
      {!(pending && !choice && editing) && (
        <CardFooter className="flex-col items-stretch gap-2 border-t bg-muted/40 py-3">
          {!pending && <DecidedLine approval={approval} />}
          {pending && choice && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {CHOICE_TEXT[choice.type]}. Decide the other{" "}
                {others === 1 ? "action" : `${others} actions`} to continue.
              </p>
              <Button variant="ghost" size="sm" onClick={() => onChoose(undefined)} disabled={busy}>
                Change
              </Button>
            </div>
          )}
          {pending && !choice && rejecting && (
            <form
              className="flex flex-col gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const text = reason.trim();
                onChoose({ type: "reject", ...(text ? { reason: text } : {}) });
                setRejecting(false);
              }}
            >
              <Textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Tell the assistant why (optional)"
                aria-label="Reason for rejecting"
                maxLength={500}
                rows={2}
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setRejecting(false)}>
                  Back
                </Button>
                <Button type="submit" variant="destructive" size="sm" disabled={busy}>
                  Reject
                </Button>
              </div>
            </form>
          )}
          {pending && !choice && !rejecting && !editing && (
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setRejecting(true)} disabled={busy}>
                Reject
              </Button>
              {canEdit(approval) && (
                <Button variant="outline" size="sm" onClick={() => setEditing(true)} disabled={busy}>
                  Edit
                </Button>
              )}
              <Button size="sm" onClick={() => onChoose({ type: "approve" })} disabled={busy}>
                Approve
              </Button>
            </div>
          )}
        </CardFooter>
      )}
    </Card>
  );
}

/** "Limit $450.00, warn at 70%": the terms the person changed, as approved. */
function editedTerms(approval: Approval, args: Record<string, unknown>, categoryName: (id: string | null) => string) {
  if (approval.action === "bulk_categorize_transactions") {
    const to = args.toCategoryId;
    return `moved to ${categoryName(typeof to === "string" ? to : null)}`;
  }
  if (approval.preview.kind !== "budget_change") return null;
  const terms = approval.preview.after;
  const parts: string[] = [];
  if (typeof args.name === "string" && args.name.trim() !== terms.name) parts.push(`named ${args.name.trim()}`);
  if (typeof args.amount === "string" && Number(args.amount) !== Number(terms.amount)) {
    parts.push(`limit ${formatMoney(args.amount, terms.currency)}`);
  }
  if (typeof args.period === "string" && args.period !== terms.period) {
    parts.push(PERIOD_LABELS[args.period as BudgetTerms["period"]].toLowerCase());
  }
  if (typeof args.alertAtPct === "number" && args.alertAtPct !== terms.alertAtPct) {
    parts.push(`warn at ${args.alertAtPct}%`);
  }
  return parts.length ? parts.join(", ") : null;
}

function DecidedLine({ approval }: { approval: Approval }) {
  const categories = useCategories(true);
  if (approval.status === "APPROVED" && approval.decision?.type === "edit") {
    const byId = new Map((categories.data ?? []).map((category) => [category.id, category.name]));
    const detail = editedTerms(approval, approval.decision.args, (id) =>
      id ? (byId.get(id) ?? "the chosen category") : "Uncategorized",
    );
    return (
      <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
        <PencilLine className="mt-0.5 size-4 shrink-0" />
        <span>Approved with your changes{detail ? `: ${detail}` : ""}</span>
      </p>
    );
  }
  if (approval.status === "APPROVED") {
    return (
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Check className="size-4" /> Approved
      </p>
    );
  }
  if (approval.status === "REJECTED") {
    const reason = approval.decision?.type === "reject" ? approval.decision.reason : undefined;
    return (
      <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
        <Ban className="mt-0.5 size-4 shrink-0" />
        <span>Rejected{reason ? `: ${reason}` : ""}</span>
      </p>
    );
  }
  return (
    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <Clock className="size-4" /> Expired
    </p>
  );
}
