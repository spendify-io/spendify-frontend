import { Suspense } from "react";
import { Wordmark } from "@/components/logo";
import { ModeToggle } from "@/components/mode-toggle";
import { headerLinks } from "@/lib/site";
import { HeaderAccount, HeaderAccountSkeleton } from "./header-account";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-10">
        <Wordmark className="justify-self-start" />
        <nav aria-label="Main" className="hidden lg:block">
          <NavLinks links={headerLinks} className="flex items-center gap-1" />
        </nav>
        <div className="ml-auto flex items-center gap-2 justify-self-end">
          <ModeToggle />
          <div className="hidden lg:block">
            <Suspense fallback={<HeaderAccountSkeleton />}>
              <HeaderAccount />
            </Suspense>
          </div>
          <MobileNav
            account={
              <Suspense fallback={<HeaderAccountSkeleton stacked />}>
                <HeaderAccount stacked />
              </Suspense>
            }
          />
        </div>
      </div>
    </header>
  );
}
