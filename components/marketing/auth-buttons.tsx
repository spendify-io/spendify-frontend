import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AuthButtons({ stacked }: { stacked?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2", stacked && "w-full")}>
      <Link
        href="/login"
        className={cn(buttonVariants({ variant: "outline", size: "lg" }), stacked && "flex-1")}
      >
        Log in
      </Link>
      <Link
        href="/register"
        className={cn(buttonVariants({ size: "lg" }), stacked && "flex-1")}
      >
        Sign up
      </Link>
    </div>
  );
}
