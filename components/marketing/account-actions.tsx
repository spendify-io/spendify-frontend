"use client";

import Link from "next/link";
import { AccountMenu, UserAvatar } from "@/components/account-menu";
import { Button, buttonVariants } from "@/components/ui/button";
import type { SessionUser } from "@/lib/contracts/auth";
import { firstName } from "@/lib/user";
import { cn } from "@/lib/utils";

/** "Continue as …" plus the account menu, for a signed-in visitor. */
export function AccountActions({ user, stacked }: { user: SessionUser; stacked?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2", stacked && "w-full")}>
      <Link
        href="/app/dashboard"
        className={cn(buttonVariants({ size: "lg" }), stacked && "flex-1")}
      >
        Continue as {firstName(user)}
      </Link>
      <AccountMenu
        user={user}
        side={stacked ? "top" : "bottom"}
        trigger={
          <Button variant="ghost" size="icon-lg" className="rounded-full">
            <UserAvatar user={user} />
            <span className="sr-only">Open account menu</span>
          </Button>
        }
      />
    </div>
  );
}
