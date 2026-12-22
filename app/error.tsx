"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Wordmark } from "@/components/logo";
import { Button, buttonVariants } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-6 py-10">
      <title>Spendify - Internal Server Error</title>
      <Wordmark />
      <main className="mt-20">
        <p className="text-6xl font-bold tracking-tight text-destructive tabular">500</p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Internal server error</h1>
        <p className="mt-2 text-muted-foreground">
          Oops, looks like we broke something. An unexpected error occurred.
        </p>
        <div className="mt-8 flex flex-wrap gap-2">
          <Button size="lg" className="h-10 px-5" onClick={() => retry()}>
            Try again
          </Button>
          <Link href="/" className={buttonVariants({ variant: "outline", size: "lg", className: "h-10 px-5" })}>
            This way back to safety, please ❤️
          </Link>
        </div>
      </main>
    </div>
  );
}
