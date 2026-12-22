import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Card className="[--card-spacing:--spacing(6)]">
        <CardHeader className="text-center">
          <CardTitle>
            <h1 className="text-xl font-semibold tracking-tight">Log in to Spendify</h1>
          </CardTitle>
          <CardDescription>Use the email and password you signed up with.</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
      <p className="text-center text-sm text-muted-foreground">
        New to Spendify?{" "}
        <Link href="/register" className="font-medium text-foreground underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </div>
  );
}
