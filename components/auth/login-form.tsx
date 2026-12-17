"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { ApiError, authApi } from "@/lib/api/client";
import { SigninInput } from "@/lib/contracts/auth";
import { safeNextPath } from "@/lib/redirect";
import { PasswordInput } from "./password-input";

export function LoginForm({ className }: { className?: string }) {
  const form = useForm({
    resolver: zodResolver(SigninInput),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: SigninInput) {
    try {
      await authApi.signin(values);
      const next = new URLSearchParams(window.location.search).get("next");
      // A full load, not router.push: every cache sees the new session cookies.
      window.location.assign(safeNextPath(next));
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Spendify couldn't be reached. Try again.";
      toast.add({ type: "error", title: "Couldn't log you in", description: message });
    }
  }

  return (
    <form className={className} onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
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
                autoComplete="current-password"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Button type="submit" size="lg" className="h-10" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting && <Spinner data-icon="inline-start" />}
          Log in
        </Button>
      </FieldGroup>
    </form>
  );
}
