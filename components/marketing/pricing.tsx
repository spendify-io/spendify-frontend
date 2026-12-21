import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/** No plans exist yet, so the section says that plainly instead of inventing tiers. */
export function Pricing() {
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="mx-auto max-w-7xl scroll-mt-20 px-6 pt-24 sm:pt-32 lg:px-10">
      <div className="grid gap-8 rounded-xl border bg-card p-8 sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="max-w-2xl">
          <h2 id="pricing-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Pricing
          </h2>
          <p className="mt-4 text-lg text-pretty text-muted-foreground">
            Plans and prices for the hosted app are coming soon. The code is open source on GitHub
            today.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-base")}>
            Create your account
          </Link>
          <a
            href={site.repoUrl}
            target="_blank"
            rel="noreferrer"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5 text-base")}
          >
            View on GitHub
          </a>
        </div>
      </div>
    </section>
  );
}
