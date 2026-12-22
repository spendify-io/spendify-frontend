import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/auth/register-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Create your account" };

export default function RegisterPage() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Card className="[--card-spacing:--spacing(6)]">
        <CardHeader className="text-center">
          <CardTitle>
            <h1 className="text-xl font-semibold tracking-tight">Create your Spendify account</h1>
          </CardTitle>
          <CardDescription>
            Track spending, budgets and invoices in one workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm />
        </CardContent>
      </Card>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
          Log in
        </Link>
      </p>
    </div>
  );
}
