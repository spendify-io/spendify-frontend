"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import type { NavLink } from "@/lib/site";
import { cn } from "@/lib/utils";

export function NavLinks({
  links,
  className,
  linkClassName,
}: {
  links: NavLink[];
  className?: string;
  linkClassName?: string;
}) {
  const pathname = usePathname();
  return (
    <ul className={className}>
      {links.map((link) => {
        const current = pathname === link.href;
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "text-muted-foreground aria-[current=page]:text-foreground",
                linkClassName,
              )}
            >
              {link.title}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
