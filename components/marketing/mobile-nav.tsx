"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { headerLinks } from "@/lib/site";
import { NavLinks } from "./nav-links";

/** The header's links in a sheet on small screens. Closes on navigation. */
export function MobileNav({ account }: { account: React.ReactNode }) {
  const pathname = usePathname();
  // Remember which page the sheet was opened on; navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);

  return (
    <Sheet
      open={openOn === pathname}
      onOpenChange={(open) => setOpenOn(open ? pathname : null)}
    >
      <SheetTrigger render={<Button variant="outline" size="icon-lg" className="md:hidden" />}>
        <Menu />
        <span className="sr-only">Open menu</span>
      </SheetTrigger>
      <SheetContent side="right" className="w-full gap-6 p-6 sm:max-w-sm">
        <SheetHeader className="p-0">
          <SheetTitle>
            <Wordmark />
          </SheetTitle>
        </SheetHeader>
        <nav aria-label="Main">
          <NavLinks
            links={headerLinks}
            className="flex flex-col gap-1"
            linkClassName="h-11 w-full justify-start px-3 text-base"
          />
        </nav>
        <div className="mt-auto">{account}</div>
      </SheetContent>
    </Sheet>
  );
}
