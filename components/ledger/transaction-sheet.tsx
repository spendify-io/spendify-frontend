"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { toast } from "@/components/ui/toast";
import { useRefreshLedger, useTransactionUndoToast } from "@/hooks/use-ledger";
import { transactionsApi } from "@/lib/api/ledger";
import type { Category } from "@/lib/contracts/categories";
import { IsoDate, Money } from "@/lib/contracts/primitives";
import {
  CreateTransactionInput,
  type Transaction,
  TxnType,
} from "@/lib/contracts/transactions";
import { todayIso } from "@/lib/format";
import { applyServerErrors, errorMessage } from "@/lib/form-errors";
import { CategorySelect } from "./category-select";

const fields = CreateTransactionInput.shape;

const TransactionForm = z.object({
  type: TxnType,
  amount: Money,
  occurredOn: IsoDate,
  merchant: fields.merchant.unwrap(),
  description: fields.description.unwrap(),
  notes: fields.notes.unwrap(),
  /** "" for no category. */
  categoryId: z.string(),
});
type TransactionForm = z.infer<typeof TransactionForm>;

const FORM_FIELDS = [
  "type",
  "amount",
  "occurredOn",
  "merchant",
  "description",
  "notes",
  "categoryId",
] as const;

const TYPES = [
  { value: "EXPENSE", label: "Expense", icon: ArrowUpRight },
  { value: "INCOME", label: "Income", icon: ArrowDownLeft },
  { value: "TRANSFER", label: "Transfer", icon: ArrowLeftRight },
] as const;

/** Categories a transaction of this type may take. */
export function categoriesFor(
  type: TxnType,
  categories: Category[],
): Category[] {
  return type === "TRANSFER"
    ? categories
    : categories.filter((c) => c.kind === type);
}

interface TransactionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The transaction to edit; null to add a new one. */
  transaction: Transaction | null;
  categories: Category[];
}

export function TransactionSheet({
  open,
  onOpenChange,
  transaction,
  categories,
}: TransactionSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>
            {transaction ? "Edit transaction" : "Add transaction"}
          </SheetTitle>
          <SheetDescription>
            {transaction
              ? "Change any detail. You can undo it right after."
              : "Record money you spent or received."}
          </SheetDescription>
        </SheetHeader>
        {open && (
          <TransactionFormBody
            key={transaction?.id ?? "new"}
            transaction={transaction}
            categories={categories}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function TransactionFormBody({
  transaction,
  categories,
  onDone,
}: {
  transaction: Transaction | null;
  categories: Category[];
  onDone: () => void;
}) {
  const { activeWorkspace } = useSession();
  const currency = transaction?.currency ?? activeWorkspace.baseCurrency;
  const refresh = useRefreshLedger();
  const notify = useTransactionUndoToast();
  // One key per form, so a retried submit can't record the expense twice.
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [deleting, setDeleting] = useState(false);

  const form = useForm<TransactionForm>({
    resolver: zodResolver(TransactionForm),
    defaultValues: transaction
      ? {
          type: transaction.type,
          amount: transaction.amount,
          occurredOn: transaction.occurredOn,
          merchant: transaction.merchant ?? "",
          description: transaction.description ?? "",
          notes: transaction.notes ?? "",
          categoryId: transaction.categoryId ?? "",
        }
      : {
          type: "EXPENSE",
          amount: "",
          occurredOn: todayIso(),
          merchant: "",
          description: "",
          notes: "",
          categoryId: "",
        },
  });
  const type = useWatch({ control: form.control, name: "type" });
  const live = categories.filter(
    (c) => !c.archivedAt || c.id === transaction?.categoryId,
  );
  const options = categoriesFor(type, live);

  async function onSubmit(values: TransactionForm) {
    try {
      if (transaction) {
        const result = await transactionsApi.update(transaction.id, {
          type: values.type,
          amount: values.amount,
          occurredOn: values.occurredOn,
          merchant: values.merchant || null,
          description: values.description || null,
          notes: values.notes || null,
          categoryId: values.categoryId || null,
        });
        notify("Changes saved", result.auditEventId);
      } else {
        const result = await transactionsApi.create(
          {
            type: values.type,
            amount: values.amount,
            occurredOn: values.occurredOn,
            merchant: values.merchant || undefined,
            description: values.description || undefined,
            notes: values.notes || undefined,
            categoryId: values.categoryId || undefined,
          },
          idempotencyKey,
        );
        notify("Transaction added", result.auditEventId);
      }
      await refresh();
      onDone();
    } catch (error) {
      const leftover = applyServerErrors(error, form.setError, FORM_FIELDS);
      if (leftover)
        toast.add({
          type: "error",
          title: "Couldn't save the transaction",
          description: leftover,
        });
    }
  }

  async function onDelete() {
    if (!transaction) return;
    setDeleting(true);
    try {
      const result = await transactionsApi.remove(transaction.id);
      notify("Transaction deleted", result.auditEventId);
      await refresh();
      onDone();
    } catch (error) {
      toast.add({
        type: "error",
        title: "Couldn't delete the transaction",
        description: errorMessage(error),
      });
      setDeleting(false);
    }
  }

  const busy = form.formState.isSubmitting || deleting;

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <FieldGroup className="flex-1 overflow-y-auto p-4">
        <Controller
          name="type"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel id="txn-type-label">Type</FieldLabel>
              <ToggleGroup
                aria-labelledby="txn-type-label"
                variant="outline"
                spacing={0}
                className="w-full"
                value={[field.value]}
                onValueChange={(value) => {
                  const next = value[0] as TxnType | undefined;
                  if (!next) return;
                  field.onChange(next);
                  // Drop a category that doesn't fit the new type.
                  const chosen = form.getValues("categoryId");
                  if (
                    chosen &&
                    !categoriesFor(next, live).some((c) => c.id === chosen)
                  ) {
                    form.setValue("categoryId", "");
                  }
                }}
              >
                {TYPES.map((option) => (
                  <ToggleGroupItem
                    key={option.value}
                    value={option.value}
                    className="flex-1"
                  >
                    <option.icon />
                    {option.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Field>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="amount"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="txn-amount">Amount</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    {...field}
                    id="txn-amount"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0.00"
                    className="tabular"
                    aria-invalid={fieldState.invalid}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>{currency}</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
          <Controller
            name="occurredOn"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="txn-date">Date</FieldLabel>
                <Input
                  {...field}
                  id="txn-date"
                  type="date"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </div>
        <Controller
          name="merchant"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="txn-merchant">
                {type === "INCOME" ? "From" : "Merchant"}
              </FieldLabel>
              <Input
                {...field}
                id="txn-merchant"
                autoComplete="off"
                placeholder={
                  type === "INCOME" ? "Who paid you" : "Where you spent it"
                }
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="categoryId"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="txn-category">Category</FieldLabel>
              <CategorySelect
                id="txn-category"
                value={field.value || null}
                onValueChange={(id) => field.onChange(id ?? "")}
                categories={options}
                noneLabel="Uncategorized"
                grouped={type === "TRANSFER"}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="description"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="txn-description">Description</FieldLabel>
              <Input
                {...field}
                id="txn-description"
                autoComplete="off"
                placeholder="What it was for"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="notes"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="txn-notes">Notes</FieldLabel>
              <Textarea
                {...field}
                id="txn-notes"
                rows={3}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>
      <SheetFooter className="flex-row border-t">
        {transaction && (
          <Button
            type="button"
            variant="outline"
            onClick={onDelete}
            disabled={busy}
            className="text-destructive"
          >
            {deleting ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <Trash2 data-icon="inline-start" />
            )}
            Delete
          </Button>
        )}
        <Button type="submit" disabled={busy} className="ml-auto">
          {form.formState.isSubmitting && <Spinner data-icon="inline-start" />}
          {transaction ? "Save changes" : "Add transaction"}
        </Button>
      </SheetFooter>
    </form>
  );
}
