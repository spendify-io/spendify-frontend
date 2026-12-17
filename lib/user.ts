import type { SessionUser } from "@/lib/contracts/auth";

export function displayName(user: SessionUser): string {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return name || user.email;
}

export function firstName(user: SessionUser): string {
  return user.firstName?.trim() || user.email.split("@")[0];
}

export function initials(user: SessionUser): string {
  const letters = [user.firstName, user.lastName]
    .map((part) => part?.trim().charAt(0) ?? "")
    .join("");
  return (letters || user.email.charAt(0)).toUpperCase();
}
