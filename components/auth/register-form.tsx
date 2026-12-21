"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useSyncExternalStore } from "react";
import { Controller, useForm } from "react-hook-form";
import { CurrencyPicker } from "@/components/settings/locale-pickers";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { ApiError, authApi } from "@/lib/api/client";
import { SignupInput } from "@/lib/contracts/auth";
import { deviceTimeZone, guessCurrency } from "@/lib/locale";
import { PasswordInput } from "./password-input";

const noSubscribe = () => () => {};

/** A first guess at the home currency, from the browser's language region. */
function useGuessedCurrency(): string {
  return useSyncExternalStore(
    noSubscribe,
    () => guessCurrency(navigator.language),
    () => "USD",
  );
}

export function RegisterForm({ className }: { className?: string }) {
  const form = useForm({
    resolver: zodResolver(SignupInput),
    defaultValues: { firstName: "", lastName: "", email: "", password: "" },
  });

  const guessedCurrency = useGuessedCurrency();

  async function onSubmit(values: SignupInput) {
    try {
      await authApi.signup({
        ...values,
        baseCurrency: values.baseCurrency ?? guessedCurrency,
        timezone: deviceTimeZone(),
      });
      // A full load, not router.push: every cache sees the new session cookies.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/dashboard");
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        form.setError("email", { message: error.message }, { shouldFocus: true });
        return;
      }
      const message =
        error instanceof ApiError ? error.message : "Spendify couldn't be reached. Try again.";
      toast.add({ type: "error", title: "Couldn't create your account", description: message });
    }
  }

  return (
    <form className={className} onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="firstName"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="first-name">First name</FieldLabel>
                <Input
                  {...field}
                  id="first-name"
                  autoComplete="given-name"
                  className="h-10"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="lastName"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="last-name">Last name</FieldLabel>
                <Input
                  {...field}
                  id="last-name"
                  autoComplete="family-name"
                  className="h-10"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </div>
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                {...field}
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="h-10"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <PasswordInput
                {...field}
                id="password"
                autoComplete="new-password"
                aria-invalid={fieldState.invalid}
                aria-describedby="password-hint"
              />
              {fieldState.invalid ? (
                <FieldError errors={[fieldState.error]} />
              ) : (
                <FieldDescription id="password-hint">Use at least 12 characters.</FieldDescription>
              )}
            </Field>
          )}
        />
        <Controller
          name="baseCurrency"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="base-currency">Home currency</FieldLabel>
              <CurrencyPicker
                id="base-currency"
                value={field.value ?? guessedCurrency}
                onValueChange={field.onChange}
                aria-invalid={fieldState.invalid}
                aria-describedby="base-currency-hint"
              />
              {fieldState.invalid ? (
                <FieldError errors={[fieldState.error]} />
              ) : (
                <FieldDescription id="base-currency-hint">
                  Totals and budgets use it. Your time zone comes from this device; change
                  either in Preferences.
                </FieldDescription>
              )}
            </Field>
          )}
        />
        <Button type="submit" size="lg" className="h-10" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting && <Spinner data-icon="inline-start" />}
          Create account
        </Button>
      </FieldGroup>
    </form>
  );
}
