"use client";

import { useId, useState } from "react";
import type { z } from "zod";
import { CategorySelect } from "@/components/ledger/category-select";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCategories } from "@/hooks/use-ledger";
import type { Approval, BudgetTerms } from "@/lib/contracts/agent";
import { CreateBudgetInput, UpdateBudgetCommand, type BudgetPeriod } from "@/lib/contracts/budgets";
import { BulkCategorizeInput } from "@/lib/contracts/transactions";

type Args = Record<string, unknown>;

const PERIODS: { value: BudgetPeriod; label: string }[] = [
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "YEARLY", label: "Yearly" },
];

/**
 * Actions whose proposal the person may adjust before approving. Deletes are
 * approve-or-reject only: there is nothing to adjust in "remove these".
 */
export function canEdit(approval: Approval): boolean {
  if (approval.status !== "PENDING" || approval.risk === "DESTRUCTIVE") return false;
  if (approval.action === "create_budget" || approval.action === "update_budget") {
    return approval.preview.kind === "budget_change";
  }
  return approval.action === "bulk_categorize_transactions";
}

function proposedArgs(approval: Approval): Args {
  return approval.args && typeof approval.args === "object" ? { ...(approval.args as Args) } : {};
}

/** The first message for each field the schema rejected. */
function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
}

interface EditProps {
  approval: Approval;
  busy: boolean;
  onCancel: () => void;
  /** The full arguments to run the action with instead. */
  onSave: (args: Args) => void;
}

/** The proposal as a small form; saving approves it with the changes. */
export function ApprovalEdit(props: EditProps) {
  const { preview } = props.approval;
  if (preview.kind === "budget_change") return <BudgetEdit {...props} terms={preview.after} />;
  return <CategoryEdit {...props} />;
}

function BudgetEdit({ approval, busy, onCancel, onSave, terms }: EditProps & { terms: BudgetTerms }) {
  const id = useId();
  const [values, setValues] = useState({
    name: terms.name,
    amount: terms.amount,
    period: terms.period,
    alertAtPct: String(terms.alertAtPct),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Only what the person changed goes over what the assistant proposed.
  const changes: Args = {};
  if (values.name.trim() !== terms.name) changes.name = values.name;
  // "400" and "400.00" are the same limit; anything unreadable counts as a change and fails below.
  if (Number(values.amount) !== Number(terms.amount)) changes.amount = values.amount;
  if (values.period !== terms.period) changes.period = values.period;
  if (values.alertAtPct !== String(terms.alertAtPct)) {
    changes.alertAtPct = values.alertAtPct.trim() === "" ? Number.NaN : Number(values.alertAtPct);
  }
  const changed = Object.keys(changes).length > 0;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const args = { ...proposedArgs(approval), ...changes };
    const schema = approval.action === "create_budget" ? CreateBudgetInput : UpdateBudgetCommand;
    const parsed = schema.safeParse(args);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    onSave(args);
  }

  const set = (key: keyof typeof values) => (value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
      <FieldGroup className="gap-3">
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
          <Input
            id={`${id}-name`}
            value={values.name}
            onChange={(event) => set("name")(event.target.value)}
            aria-invalid={!!errors.name}
            autoComplete="off"
            autoFocus
          />
          {errors.name && <FieldError>{errors.name}</FieldError>}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field data-invalid={!!errors.amount}>
            <FieldLabel htmlFor={`${id}-amount`}>Limit</FieldLabel>
            <InputGroup>
              <InputGroupInput
                id={`${id}-amount`}
                value={values.amount}
                onChange={(event) => set("amount")(event.target.value)}
                inputMode="decimal"
                autoComplete="off"
                className="tabular"
                aria-invalid={!!errors.amount}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText>{terms.currency}</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
            {errors.amount && <FieldError>{errors.amount}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-period`}>Every</FieldLabel>
            <Select
              value={values.period}
              onValueChange={(value) => value && set("period")(value)}
              items={PERIODS}
            >
              <SelectTrigger id={`${id}-period`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {PERIODS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field data-invalid={!!errors.alertAtPct}>
          <FieldLabel htmlFor={`${id}-alert`}>Warn me at</FieldLabel>
          <InputGroup className="w-28">
            <InputGroupInput
              id={`${id}-alert`}
              value={values.alertAtPct}
              onChange={(event) => set("alertAtPct")(event.target.value)}
              inputMode="numeric"
              className="tabular"
              aria-invalid={!!errors.alertAtPct}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>%</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
          {errors.alertAtPct && <FieldError>{errors.alertAtPct}</FieldError>}
        </Field>
        {errors.form && <FieldError>{errors.form}</FieldError>}
      </FieldGroup>
      <EditActions busy={busy} changed={changed} onCancel={onCancel} />
    </form>
  );
}

function CategoryEdit({ approval, busy, onCancel, onSave }: EditProps) {
  const id = useId();
  const proposed = proposedArgs(approval);
  const initial = typeof proposed.toCategoryId === "string" ? proposed.toCategoryId : null;
  const [categoryId, setCategoryId] = useState<string | null>(initial);
  const [error, setError] = useState("");
  const categories = useCategories();
  const live = (categories.data ?? []).filter((category) => !category.archivedAt);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const args = { ...proposed, toCategoryId: categoryId };
    const parsed = BulkCategorizeInput.safeParse(args);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the category");
      return;
    }
    onSave(args);
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={`${id}-category`}>Move them to</FieldLabel>
        <CategorySelect
          id={`${id}-category`}
          value={categoryId}
          onValueChange={(next) => {
            setCategoryId(next);
            setError("");
          }}
          categories={live}
          noneLabel="Uncategorized"
          grouped
          aria-invalid={!!error}
        />
        {error && <FieldError>{error}</FieldError>}
      </Field>
      <EditActions busy={busy} changed={categoryId !== initial} onCancel={onCancel} />
    </form>
  );
}

function EditActions({ busy, changed, onCancel }: { busy: boolean; changed: boolean; onCancel: () => void }) {
  return (
    <div className="flex justify-end gap-2">
      <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" size="sm" disabled={busy || !changed}>
        Approve with changes
      </Button>
    </div>
  );
}
