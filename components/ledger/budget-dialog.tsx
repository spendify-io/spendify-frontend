"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { budgetsApi } from "@/lib/api/ledger";
import { BudgetPeriod, type BudgetStatus, CreateBudgetInput } from "@/lib/contracts/budgets";
import type { Category } from "@/lib/contracts/categories";
import { Money } from "@/lib/contracts/primitives";
import { applyServerErrors } from "@/lib/form-errors";
import { CategorySelect } from "./category-select";

const fields = CreateBudgetInput.shape;

const BudgetForm = z.object({
  name: fields.name,
  /** "" for all expenses. */
  categoryId: z.string(),
  amount: Money,
  period: BudgetPeriod,
  alertAtPct: z.coerce
    .number({ error: "Enter a percentage" })
    .int({ error: "Use a whole number" })
    .min(1, { error: "Use 1 to 100" })
    .max(100, { error: "Use 1 to 100" }),
});
type BudgetFormInput = z.input<typeof BudgetForm>;
type BudgetForm = z.output<typeof BudgetForm>;

const FORM_FIELDS = ["name", "categoryId", "amount", "period", "alertAtPct"] as const;

export const PERIOD_LABELS: Record<BudgetPeriod, string> = {
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  YEARLY: "Yearly",
};
const PERIOD_ITEMS = BudgetPeriod.options.map((value) => ({ value, label: PERIOD_LABELS[value] }));

interface BudgetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The budget to edit; null for a new one. */
  budget: BudgetStatus | null;
  categories: Category[];
  onSaved: (budget: BudgetStatus, created: boolean) => void;
}

export function BudgetDialog({ open, onOpenChange, budget, categories, onSaved }: BudgetDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{budget ? "Edit budget" : "New budget"}</DialogTitle>
          <DialogDescription>
            A spending limit that starts again every period. Expenses in the budget&apos;s currency count
            toward it.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <BudgetFormBody
            key={budget?.id ?? "new"}
            budget={budget}
            categories={categories}
            onSaved={(saved, created) => {
              onSaved(saved, created);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function BudgetFormBody({
  budget,
  categories,
  onSaved,
}: {
  budget: BudgetStatus | null;
  categories: Category[];
  onSaved: (budget: BudgetStatus, created: boolean) => void;
}) {
  const { activeWorkspace } = useSession();
  const currency = budget?.currency ?? activeWorkspace.baseCurrency;
  const expenseCategories = categories.filter(
    (c) => c.kind === "EXPENSE" && (!c.archivedAt || c.id === budget?.categoryId),
  );
  const form = useForm<BudgetFormInput, unknown, BudgetForm>({
    resolver: zodResolver(BudgetForm),
    defaultValues: {
      name: budget?.name ?? "",
      categoryId: budget?.categoryId ?? "",
      amount: budget?.amount ?? "",
      period: budget?.period ?? "MONTHLY",
      alertAtPct: budget?.alertAtPct ?? 80,
    },
  });

  async function onSubmit(values: BudgetForm) {
    const body = {
      name: values.name,
      amount: values.amount,
      period: values.period,
      alertAtPct: values.alertAtPct,
    };
    try {
      if (budget) {
        const saved = await budgetsApi.update(budget.id, { ...body, categoryId: values.categoryId || null });
        onSaved(saved, false);
      } else {
        const saved = await budgetsApi.create({ ...body, categoryId: values.categoryId || undefined });
        onSaved(saved, true);
      }
    } catch (error) {
      const leftover = applyServerErrors(error, form.setError, FORM_FIELDS);
      if (leftover) toast.add({ type: "error", title: "Couldn't save the budget", description: leftover });
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="budget-name">Name</FieldLabel>
              <Input {...field} id="budget-name" autoComplete="off" placeholder="Groceries" aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="categoryId"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="budget-category">Category</FieldLabel>
              <CategorySelect
                id="budget-category"
                value={field.value || null}
                onValueChange={(id) => field.onChange(id ?? "")}
                categories={expenseCategories}
                noneLabel="All expenses"
                aria-invalid={fieldState.invalid}
              />
              <FieldDescription>Subcategories count toward their parent.</FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="amount"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="budget-amount">Limit</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    {...field}
                    id="budget-amount"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="400.00"
                    className="tabular"
                    aria-invalid={fieldState.invalid}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>{currency}</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="period"
            control={form.control}
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="budget-period">Every</FieldLabel>
                <Select value={field.value} onValueChange={(value) => value && field.onChange(value)} items={PERIOD_ITEMS}>
                  <SelectTrigger id="budget-period" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {PERIOD_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          />
        </div>
        <Controller
          name="alertAtPct"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="budget-alert">Warn me at</FieldLabel>
              <InputGroup className="w-32">
                <InputGroupInput
                  id="budget-alert"
                  inputMode="numeric"
                  value={String(field.value ?? "")}
                  onChange={(event) => field.onChange(event.target.value)}
                  onBlur={field.onBlur}
                  className="tabular"
                  aria-invalid={fieldState.invalid}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>%</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription>Of the limit spent.</FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <DialogFooter>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Spinner data-icon="inline-start" />}
            {budget ? "Save changes" : "Create budget"}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}
