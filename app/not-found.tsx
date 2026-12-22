import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Not Found" };

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-6 py-10">
      <Wordmark />
      <main className="mt-20">
        <p className="text-6xl font-bold tracking-tight text-brand tabular">404</p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Not Found</h1>
        <p className="mt-2 text-muted-foreground">
          The page you&apos;re looking for was not found.
        </p>
        <Link href="/" className={buttonVariants({ size: "lg", className: "mt-8 h-10 px-5" })}>
          Return to home
        </Link>
      </main>
    </div>
  );
}
