"use client";

import { useSession } from "@/components/session-provider";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { initials } from "@/lib/user";

/** The signed-in user's details. Read-only until profile editing ships. */
export function ProfileDetails() {
  const { user } = useSession();
  return (
    <div className="flex flex-col gap-6">
      <span className="flex size-24 items-center justify-center rounded-full bg-accent text-3xl font-semibold text-accent-foreground">
        {initials(user)}
      </span>
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="first-name">First name</FieldLabel>
            <Input id="first-name" value={user.firstName ?? ""} readOnly className="h-10" />
          </Field>
          <Field>
            <FieldLabel htmlFor="last-name">Last name</FieldLabel>
            <Input id="last-name" value={user.lastName ?? ""} readOnly className="h-10" />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" type="email" value={user.email} readOnly className="h-10" />
        </Field>
        <FieldDescription>Editing your profile and password is on its way.</FieldDescription>
      </FieldGroup>
    </div>
  );
}
