import { Construction } from "lucide-react";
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

/** The shared page for sections that are still being built. */
export function UnderConstruction({
  title = "Construction",
  backHref = "/",
  backLabel = "Return to home",
}: {
  title?: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <Empty className="mx-auto my-16 max-w-xl">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Construction />
        </EmptyMedia>
        <EmptyTitle>
          <h1>{title}</h1>
        </EmptyTitle>
        <EmptyDescription>The page you&apos;re looking for is in progress.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link href={backHref} className={buttonVariants()}>
          {backLabel}
        </Link>
      </EmptyContent>
    </Empty>
  );
}
