import { GitFork, Star } from "lucide-react";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Wordmark } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import {
  footerProductLinks,
  footerSupportLinks,
  site,
  type NavLink,
} from "@/lib/site";
import { cn } from "@/lib/utils";

function FooterColumn({ title, links }: { title: string; links: NavLink[] }) {
  return (
    <div>
      <h2 className="text-base font-semibold">{title}</h2>
      <ul className="mt-3 flex flex-col gap-2 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {link.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Reading the clock needs a cache boundary under Cache Components.
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t bg-muted/50 sm:mt-28">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.4fr] lg:px-10">
        <div>
          <Wordmark />
          <p className="mt-2 font-medium text-muted-foreground">{site.tagline}</p>
        </div>
        <FooterColumn title="Product" links={footerProductLinks} />
        <FooterColumn title="Support" links={footerSupportLinks} />
        <div>
          <h2 className="text-base font-semibold">Community</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={site.repoUrl}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants()}
            >
              Contribute
              <GitFork data-icon="inline-end" />
            </a>
            <a
              href={site.repoUrl}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ variant: "outline" })}
            >
              Star us on GitHub
              <Star data-icon="inline-end" />
            </a>
          </div>
        </div>
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-7xl px-6 py-4 text-center text-sm text-muted-foreground lg:px-10">
          &copy; <CopyrightYear />{" "}
          <a
            href={site.repoUrl}
            className={cn("font-semibold text-foreground underline-offset-4 hover:underline")}
          >
            Spendify
          </a>{" "}
          | Open Source Software 💜
        </p>
      </div>
    </footer>
  );
}
