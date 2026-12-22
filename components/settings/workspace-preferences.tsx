"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api/client";
import { workspacesApi } from "@/lib/api/workspaces";
import { CurrencyPicker, TimeZonePicker } from "./locale-pickers";

interface Values {
  baseCurrency: string;
  timezone: string;
}

/** The active workspace's home currency and time zone. Owners and admins can change them. */
export function WorkspacePreferences() {
  const { activeWorkspace } = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();
  const canEdit = activeWorkspace.role === "OWNER" || activeWorkspace.role === "ADMIN";

  const form = useForm<Values>({
    defaultValues: {
      baseCurrency: activeWorkspace.baseCurrency,
      timezone: activeWorkspace.timezone,
    },
  });
  const { dirtyFields, isDirty, isSubmitting } = form.formState;

  async function onSubmit(values: Values) {
    try {
      const saved = await workspacesApi.updateCurrent({
        baseCurrency: dirtyFields.baseCurrency ? values.baseCurrency : undefined,
        timezone: dirtyFields.timezone ? values.timezone : undefined,
      });
      form.reset({ baseCurrency: saved.baseCurrency, timezone: saved.timezone });
      toast.add({ type: "success", title: "Preferences saved" });
      // Amounts and "this month" may read differently now.
      void queryClient.invalidateQueries();
      router.refresh();
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Spendify couldn't be reached. Try again.";
      toast.add({ type: "error", title: "Couldn't save preferences", description: message });
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        {!canEdit && (
          <p className="rounded-lg border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
            Only the workspace owner or an admin can change these.
          </p>
        )}
        <Controller
          name="baseCurrency"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="base-currency">Home currency</FieldLabel>
              <CurrencyPicker
                id="base-currency"
                value={field.value}
                onValueChange={field.onChange}
                disabled={!canEdit}
                aria-describedby="base-currency-hint"
              />
              <FieldDescription id="base-currency-hint">
                New transactions and budgets start in this currency. Existing ones keep theirs.
              </FieldDescription>
            </Field>
          )}
        />
        <Controller
          name="timezone"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="time-zone">Time zone</FieldLabel>
              <TimeZonePicker
                id="time-zone"
                value={field.value}
                onValueChange={field.onChange}
                disabled={!canEdit}
                aria-describedby="time-zone-hint"
              />
              <FieldDescription id="time-zone-hint">
                Decides when a day, and so a budget month, starts and ends.
              </FieldDescription>
            </Field>
          )}
        />
        {canEdit && (
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={!isDirty || isSubmitting}
              onClick={() => form.reset()}
            >
              Discard
            </Button>
            <Button type="submit" disabled={!isDirty || isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              Save changes
            </Button>
          </div>
        )}
      </FieldGroup>
    </form>
  );
}
