"use client";

import { Ban, Check, ChevronRight, Clock, Paperclip, PencilLine, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { categoriesFor } from "@/components/ledger/transaction-sheet";
import { CategorySelect } from "@/components/ledger/category-select";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useCategories } from "@/hooks/use-ledger";
import { signedMoney } from "@/lib/agent/tool-labels";
import type { Approval, ApprovalDecision, ImportRow, Preview } from "@/lib/contracts/agent";
import type { Category } from "@/lib/contracts/categories";
import type { ImportDecisionRow, PostImportInput } from "@/lib/contracts/ingestion";
import { formatDay, formatDayRange } from "@/lib/format";

type ImportPreview = Extract<Preview, { kind: "document_import" }>;

interface Choice {
  include: boolean;
  categoryId: string | null;
}

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** What the primary button does with the rows as they are now. */
function actionLabel(adds: number, attaches: number, paper: string): string {
  if (adds > 0 && attaches > 0) return `Add ${plural(adds, "transaction")} and attach`;
  if (adds > 0) return `Add ${plural(adds, "transaction")}`;
  if (attaches > 0) return `Attach the ${paper}`;
  return "Nothing selected";
}

function RowLine({
  row,
  choice,
  categories,
  disabled,
  onChange,
}: {
  row: ImportRow;
  choice: Choice;
  categories: Category[];
  disabled: boolean;
  onChange: (change: Partial<Choice>) => void;
}) {
  const name = row.merchant ?? row.description ?? "No details";
  const attach = row.status === "attach";
  const checkboxId = `import-${row.ref}`;
  return (
    <li className="flex gap-2.5 px-3 py-2" data-excluded={!choice.include || undefined}>
      <Checkbox
        id={checkboxId}
        className="mt-0.5"
        checked={choice.include}
        disabled={disabled}
        onCheckedChange={(checked) => onChange({ include: checked })}
        aria-label={`${attach ? "Attach to" : "Add"} ${name} on ${formatDay(row.occurredOn)}`}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={checkboxId} className="flex min-w-0 items-start gap-1.5 font-medium">
            {attach && <Paperclip className="mt-1 size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
            <span className="min-w-0 wrap-break-word">
              {attach && row.match ? `Attach to ${row.match.merchant ?? row.match.description ?? "a payment"}` : name}
            </span>
          </label>
          <span className="shrink-0 tabular">{signedMoney(row)}</span>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {row.lowConfidence && (
            <Badge variant="outline" className="h-5 shrink-0 gap-1 border-attention/40 px-1.5 text-[0.7rem] text-attention">
              <TriangleAlert className="size-3" aria-hidden />
              Check
            </Badge>
          )}
          <span className="shrink-0">{formatDay(row.occurredOn)}</span>
          {row.description && row.description !== name && (
            <span className="min-w-0 truncate">{row.description}</span>
          )}
          {attach && row.match && row.match.occurredOn !== row.occurredOn && (
            <span className="shrink-0">Payment on {formatDay(row.match.occurredOn)}</span>
          )}
          {row.status === "possible_duplicate" && row.match && (
            <span className="min-w-0 truncate">
              Looks like {row.match.merchant ?? row.match.description ?? "a transaction"} on{" "}
              {formatDay(row.match.occurredOn)}
            </span>
          )}
        </div>
        {!attach && choice.include && (
          <CategorySelect
            size="sm"
            className="h-7 w-full max-w-56"
            aria-label={`Category for ${name}`}
            value={choice.categoryId}
            onValueChange={(categoryId) => onChange({ categoryId })}
            categories={categoriesFor(row.type, categories)}
            noneLabel="Uncategorized"
            disabled={disabled}
          />
        )}
      </div>
    </li>
  );
}

function Section({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Collapsible defaultOpen={defaultOpen}>
      <CollapsibleTrigger className="group/trigger flex w-full items-center gap-1.5 rounded-md py-1 text-left text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
        <ChevronRight className="size-4 transition-transform group-data-panel-open/trigger:rotate-90" aria-hidden />
        {title}
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-1.5">{children}</CollapsibleContent>
    </Collapsible>
  );
}

const DECIDED: Record<ApprovalDecision["type"], { icon: typeof Check; text: string }> = {
  approve: { icon: Check, text: "Imported" },
  edit: { icon: PencilLine, text: "Imported with your changes" },
  reject: { icon: Ban, text: "Skipped: nothing was imported" },
};

interface DocumentImportCardProps {
  approval: Approval;
  preview: ImportPreview;
  busy: boolean;
  onChoose: (decision: ApprovalDecision) => void;
}

/**
 * The import a document review proposes: every row it would add or attach,
 * to tick, untick or refile, with lines already in the ledger listed apart.
 */
export function DocumentImportCard({ approval, preview, busy, onChoose }: DocumentImportCardProps) {
  const categories = useCategories();
  const live = useMemo(() => (categories.data ?? []).filter((c) => !c.archivedAt), [categories.data]);
  const proposed = approval.args as PostImportInput;
  const initial = useMemo(
    () => new Map(proposed.rows.map((row) => [row.ref, { include: row.include, categoryId: row.categoryId }])),
    [proposed.rows],
  );
  const [choices, setChoices] = useState(initial);
  const pending = approval.status === "PENDING";
  const paper = preview.documentKind === "INVOICE" ? "invoice" : "receipt";

  const choiceOf = (row: ImportRow): Choice =>
    choices.get(row.ref) ?? { include: row.include, categoryId: row.categoryId };
  const change = (ref: string, next: Partial<Choice>) =>
    setChoices((current) => {
      const copy = new Map(current);
      copy.set(ref, { ...(copy.get(ref) ?? { include: false, categoryId: null }), ...next });
      return copy;
    });

  const main = preview.rows.filter((row) => row.status !== "possible_duplicate");
  const maybe = preview.rows.filter((row) => row.status === "possible_duplicate");
  const included = preview.rows.filter((row) => choiceOf(row).include);
  const attaches = included.filter((row) => row.status === "attach").length;
  const adds = included.length - attaches;

  const submit = () => {
    const rows: ImportDecisionRow[] = proposed.rows.map((row) => ({
      ...row,
      ...(choices.get(row.ref) ?? {}),
    }));
    const changed = rows.some((row) => {
      const before = initial.get(row.ref);
      return before?.include !== row.include || before?.categoryId !== row.categoryId;
    });
    onChoose(changed ? { type: "edit", args: { ...proposed, rows } } : { type: "approve" });
  };

  const decided = approval.decision ? DECIDED[approval.decision.type] : null;
  const period = preview.period
    ? preview.period.from === preview.period.to
      ? formatDay(preview.period.from)
      : formatDayRange(preview.period.from, preview.period.to)
    : null;

  return (
    <Card size="sm" className={pending ? "ring-attention/45" : "opacity-80"}>
      <CardHeader>
        <CardTitle className="min-w-0 wrap-break-word">{preview.title}</CardTitle>
        <CardDescription>
          {[period, preview.summary].filter(Boolean).join(" · ") || "Check the rows, then add them."}
        </CardDescription>
        <CardAction>
          <Badge variant="secondary">Bulk change</Badge>
        </CardAction>
      </CardHeader>
      {pending && (
        <CardContent className="flex flex-col gap-3">
          {preview.warnings.length > 0 && (
            <ul className="flex flex-col gap-1 rounded-lg border border-attention/40 bg-attention/8 px-3 py-2 text-sm">
              {preview.warnings.map((warning) => (
                <li key={warning} className="flex gap-2">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0 text-attention" aria-hidden />
                  <span>{warning}</span>
                </li>
              ))}
            </ul>
          )}
          {main.length > 0 && (
            <ul
              aria-label="Rows to import"
              className="flex max-h-[28rem] flex-col divide-y overflow-y-auto rounded-lg border [&>[data-excluded]]:text-muted-foreground"
            >
              {main.map((row) => (
                <RowLine
                  key={row.ref}
                  row={row}
                  choice={choiceOf(row)}
                  categories={live}
                  disabled={busy}
                  onChange={(next) => change(row.ref, next)}
                />
              ))}
            </ul>
          )}
          {maybe.length > 0 && (
            <Section
              title={`${plural(maybe.length, "possible duplicate")}, left out`}
              defaultOpen={main.length === 0}
            >
              <p className="pb-1.5 text-xs text-muted-foreground">
                These match a transaction already in your ledger. Tick one to add it anyway.
              </p>
              <ul className="flex flex-col divide-y rounded-lg border [&>[data-excluded]]:text-muted-foreground">
                {maybe.map((row) => (
                  <RowLine
                    key={row.ref}
                    row={row}
                    choice={choiceOf(row)}
                    categories={live}
                    disabled={busy}
                    onChange={(next) => change(row.ref, next)}
                  />
                ))}
              </ul>
            </Section>
          )}
          {preview.skipped > 0 && (
            <Section title={`${plural(preview.skipped, "line")} already in your ledger`}>
              <ul className="flex flex-col divide-y rounded-lg border text-muted-foreground">
                {preview.alreadyInLedger.map((row) => (
                  <li key={row.ref} className="flex items-baseline justify-between gap-3 px-3 py-1.5 text-xs">
                    <span className="min-w-0 truncate">
                      {formatDay(row.occurredOn)} · {row.description ?? row.merchant ?? "No details"}
                    </span>
                    <span className="shrink-0 tabular">{signedMoney(row)}</span>
                  </li>
                ))}
                {preview.skipped > preview.alreadyInLedger.length && (
                  <li className="px-3 py-1.5 text-xs">
                    {preview.skipped - preview.alreadyInLedger.length} more
                  </li>
                )}
              </ul>
            </Section>
          )}
        </CardContent>
      )}
      <CardFooter className="flex-col items-stretch gap-2 border-t bg-muted/40 py-3">
        {!pending &&
          (decided ? (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <decided.icon className="size-4 shrink-0" /> {decided.text}
            </p>
          ) : (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="size-4" /> Expired
            </p>
          ))}
        {pending && (
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" size="sm" disabled={busy} onClick={() => onChoose({ type: "reject" })}>
              Skip this document
            </Button>
            <Button size="sm" disabled={busy || included.length === 0} onClick={submit}>
              {actionLabel(adds, attaches, paper)}
            </Button>
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
