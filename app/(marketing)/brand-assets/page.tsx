import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Brand Assets" };

export default function BrandAssetsPage() {
  return (
    <section className="rounded-b-[4rem] bg-foreground text-background sm:rounded-b-[6rem]">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 pt-12 pb-16 md:grid-cols-2 lg:px-10 lg:pt-20">
        <div>
          <p className="font-semibold text-amber-400 dark:text-amber-700 sm:text-lg">
            Brand assets and guidelines
          </p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            Designed with love for the future usecases.
          </h1>
          <p className="mt-4 max-w-xl opacity-85">
            Thank you for your interest in Spendify! We have created some basic guidelines
            to help you use our brand and assets including our logo, colour palette, fonts
            and other brand resources. Please spare a moment to acquaint yourself with them
            for your ease of use.
          </p>
          <Link
            href="/register"
            className={cn(buttonVariants({ size: "lg" }), "mt-8 h-11 px-6 text-base")}
          >
            Get started
          </Link>
        </div>
        <Image
          src="/brand-background.svg"
          alt=""
          width={680}
          height={563}
          className="h-auto w-full animate-float [--float-distance:-12px]"
        />
      </div>
    </section>
  );
}
