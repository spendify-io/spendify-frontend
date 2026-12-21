import {
  ChevronRight,
  CircleDollarSign,
  HandCoins,
  PiggyBank,
  SlidersHorizontal,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/session";
import { displayName, initials } from "@/lib/user";

export const metadata: Metadata = { title: "Settings" };

type Row = { title: string; href: string; icon: LucideIcon };

const accountRows: Row[] = [
  { title: "Account", href: "/dashboard/settings/profile", icon: UserRound },
  { title: "Preferences", href: "/dashboard/settings/preferences", icon: SlidersHorizontal },
];

const categoryRows: Row[] = [
  { title: "Income", href: "/dashboard/settings/category?kind=INCOME", icon: CircleDollarSign },
  { title: "Expense", href: "/dashboard/settings/category?kind=EXPENSE", icon: HandCoins },
  { title: "Budget", href: "/dashboard/budgets", icon: PiggyBank },
];

function LinkRows({ rows }: { rows: Row[] }) {
  return (
    <ItemGroup className="gap-2">
      {rows.map((row) => (
        <Item key={row.title} variant="outline" render={<Link href={row.href} />}>
          <ItemMedia variant="icon">
            <row.icon />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{row.title}</ItemTitle>
          </ItemContent>
          <ItemActions>
            <ChevronRight className="size-4 text-muted-foreground" />
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  );
}

async function ProfileCard() {
  const { user } = await getSession();
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <span className="flex size-24 shrink-0 items-center justify-center rounded-full bg-accent text-3xl font-semibold text-accent-foreground">
          {initials(user)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xl font-semibold">{displayName(user)}</p>
          <p className="truncate text-muted-foreground">{user.email}</p>
          <Link href="/dashboard/settings/profile" className={buttonVariants({ className: "mt-4" })}>
            View more profile settings
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

function ProfileCardSkeleton() {
  return (
    <Card>
      <CardContent className="flex items-center gap-6">
        <Skeleton className="size-24 rounded-full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-56" />
          <Skeleton className="mt-2 h-8 w-52" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-10">
      <h1 className="sr-only">Settings</h1>
      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">Profile</h2>
        <Suspense fallback={<ProfileCardSkeleton />}>
          <ProfileCard />
        </Suspense>
        <LinkRows rows={accountRows} />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">Category</h2>
        <LinkRows rows={categoryRows} />
      </section>
    </div>
  );
}
