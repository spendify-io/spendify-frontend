import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { HeroDemo } from "./hero-demo";

export function Hero() {
  return (
    <section className="mx-auto max-w-7xl px-6 pt-14 sm:pt-20 lg:px-10">
      <div className="max-w-4xl">
        <h1 className="text-5xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-6xl lg:text-7xl">
          Autonomous finance for modern builders
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-pretty text-muted-foreground sm:text-xl">
          Tell Spendify what you spent, in plain words. It records the expense, files it under the
          right category, keeps your budgets honest, and asks before it changes anything in bulk.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-base")}>
            Create your account
          </Link>
          <a
            href={site.repoUrl}
            target="_blank"
            rel="noreferrer"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5 text-base")}
          >
            Read the code on GitHub
          </a>
        </div>
      </div>
      <div className="mt-14 sm:mt-16">
        <HeroDemo />
        <p className="mt-3 text-sm text-muted-foreground">
          Reading receipts is being built. Typing an expense, budgets and approvals work today.
        </p>
      </div>
    </section>
  );
}
