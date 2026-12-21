import { Construction, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

/** A page whose feature isn't built yet: what it will do, and somewhere useful to go. */
export function UnderConstruction({
  title = "This page is on its way",
  description = "It isn't ready yet. Check back soon.",
  icon: Icon = Construction,
  backHref = "/",
  backLabel = "Go to the home page",
}: {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <Empty className="mx-auto my-10 max-w-2xl border border-dashed bg-card/50 py-16">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon />
        </EmptyMedia>
        <EmptyTitle>
          <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
        </EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link href={backHref} className={buttonVariants({ variant: "outline" })}>
          {backLabel}
        </Link>
      </EmptyContent>
    </Empty>
  );
}
