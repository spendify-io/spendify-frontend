import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Sign Up" };

export default function SignupPage() {
  return (
    <div className="w-full max-w-md">
      <h1 className="text-center text-4xl font-bold tracking-tight">Sign up</h1>
      <p className="mt-2 text-center text-muted-foreground">
        Start tracking expenses, budgets and invoices in one place.
      </p>
      <SignupForm className="mt-8" />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
          Log in
        </Link>
      </p>
    </div>
  );
}
