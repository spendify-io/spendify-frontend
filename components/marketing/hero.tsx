import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { HeroArt } from "./hero-art";
import { StargazerBanner } from "./stargazer-banner";

export function Hero() {
  return (
    <section className="mx-auto max-w-7xl px-6 pt-8 sm:pt-14 lg:px-10">
      <StargazerBanner />
      <div className="mt-12 grid items-center gap-12 lg:mt-16 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="animate-fall-in text-center lg:text-left">
          <h1 className="text-4xl leading-tight font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl lg:leading-[1.08]">
            Get your spending money under control and manage
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-pretty text-muted-foreground lg:mx-0">
            {site.description}
          </p>
          <Link
            href="/register"
            className={cn(buttonVariants({ size: "lg" }), "mt-8 h-11 px-6 text-base")}
          >
            Get started
          </Link>
        </div>
        <HeroArt />
      </div>
    </section>
  );
}
