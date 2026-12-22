import { cn } from "cn";
import type { CategoryRef } from "@/lib/contracts/categories";
import { Tag } from "lucide-react";
import { categoryIcons } from "@/lib/category-icons";

const FALLBACK_COLOR = "#718096";

/** The category's icon on a tint of its color. */
export function CategorySwatch({
  category,
  className,
}: {
  category: Pick<CategoryRef, "icon" | "color">;
  className?: string;
}) {
  const Icon = (category.icon && categoryIcons[category.icon]) || Tag;
  const color = category.color ?? FALLBACK_COLOR;
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-md",
        className,
      )}
      style={{
        color,
        backgroundColor: `color-mix(in oklab, ${color} 16%, transparent)`,
      }}
    >
      <Icon className="size-3.5" />
    </span>
  );
}

/** Swatch and name; a muted "Uncategorized" when there is no category. */
export function CategoryBadge({
  category,
  emptyLabel = "Uncategorized",
  className,
}: {
  category: CategoryRef | null;
  emptyLabel?: string;
  className?: string;
}) {
  if (!category) {
    return (
      <span
        className={cn(
          "flex items-center gap-2 text-muted-foreground",
          className,
        )}
      >
        <span
          aria-hidden
          className="size-6 shrink-0 rounded-md border border-dashed"
        />
        {emptyLabel}
      </span>
    );
  }
  return (
    <span className={cn("flex min-w-0 items-center gap-2", className)}>
      <CategorySwatch category={category} />
      <span className="truncate">{category.name}</span>
    </span>
  );
}
