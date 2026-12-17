import Image from "next/image";
import { site } from "@/lib/site";

/** The GitHub star prompt above the hero; it drops in last. */
export function StargazerBanner() {
  return (
    <div className="flex animate-fall-in justify-center [--fall-from:-10px] [animation-delay:1.4s]">
      <a
        href={site.repoUrl}
        target="_blank"
        rel="noreferrer"
        className="rounded-full bg-linear-to-r from-[#4299e1] to-[#805ad5] p-0.5 shadow-sm transition-shadow outline-none hover:shadow-lg focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex h-9 items-center gap-2 rounded-full bg-background px-4 text-xs font-medium sm:text-sm">
          Support us by becoming a stargazer! 🚀
          <Image
            src={site.starBadgeUrl}
            alt="Repository Star"
            width={82}
            height={20}
            unoptimized
            className="h-5 w-auto"
          />
        </span>
      </a>
    </div>
  );
}
