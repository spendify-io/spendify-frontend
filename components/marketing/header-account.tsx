import { Skeleton } from "@/components/ui/skeleton";
import { getOptionalSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { AccountActions } from "./account-actions";
import { AuthButtons } from "./auth-buttons";

/** Log in / Sign up for visitors, "Continue as …" for a signed-in user. */
export async function HeaderAccount({ stacked }: { stacked?: boolean }) {
  const me = await getOptionalSession();
  return me ? (
    <AccountActions user={me.user} stacked={stacked} />
  ) : (
    <AuthButtons stacked={stacked} />
  );
}

export function HeaderAccountSkeleton({ stacked }: { stacked?: boolean }) {
  return <Skeleton className={cn("h-9", stacked ? "w-full" : "w-40")} />;
}
