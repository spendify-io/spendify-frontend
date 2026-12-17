import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-center text-4xl font-bold tracking-tight">Log in</h1>
      <p className="mt-2 text-center text-muted-foreground">Welcome back to Spendify.</p>
      <LoginForm className="mt-8" />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to Spendify?{" "}
        <Link href="/signup" className="font-medium text-foreground underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </div>
  );
}
