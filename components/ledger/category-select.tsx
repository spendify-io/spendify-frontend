"use client";

import { cn } from "cn";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CategoryRef } from "@/lib/contracts/categories";
import { CategoryBadge } from "./category-badge";

const NONE = "__none__";

interface CategorySelectProps {
  /** A category id, null for the "no category" choice, undefined for no choice yet. */
  value: string | null | undefined;
  onValueChange: (categoryId: string | null) => void;
  categories: CategoryRef[];
  /** Label of the "no category" choice; omit to leave it out. */
  noneLabel?: string;
  placeholder?: string;
  /** Group options under Expense and Income headings. */
  grouped?: boolean;
  size?: "sm" | "default";
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  className?: string;
}

/** Picks a category, showing each with its swatch. */
export function CategorySelect({
  value,
  onValueChange,
  categories,
  noneLabel,
  placeholder = "Choose a category",
  grouped = false,
  size = "default",
  disabled,
  className,
  ...aria
}: CategorySelectProps) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const selected = value === undefined ? null : value === null ? (noneLabel ? NONE : null) : value;
  const groups = grouped
    ? [
        {
          label: "Expense",
          items: categories.filter((c) => c.kind === "EXPENSE"),
        },
        {
          label: "Income",
          items: categories.filter((c) => c.kind === "INCOME"),
        },
      ].filter((group) => group.items.length > 0)
    : [{ label: null, items: categories }];

  return (
    <Select
      value={selected}
      onValueChange={(next) =>
        onValueChange(next === NONE || next === null ? null : String(next))
      }
      disabled={disabled}
    >
      <SelectTrigger
        size={size}
        className={cn("w-full min-w-0", className)}
        {...aria}
      >
        <SelectValue placeholder={placeholder}>
          {(current: string | null) =>
            current === null ? (
              <span className="text-muted-foreground">{placeholder}</span>
            ) : (
              <CategoryBadge
                category={current === NONE ? null : (byId.get(current) ?? null)}
                emptyLabel={noneLabel}
              />
            )
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="min-w-52">
        {noneLabel && (
          <SelectGroup>
            <SelectItem value={NONE}>
              <CategoryBadge category={null} emptyLabel={noneLabel} />
            </SelectItem>
          </SelectGroup>
        )}
        {groups.map((group) => (
          <SelectGroup key={group.label ?? "all"}>
            {group.label && <SelectLabel>{group.label}</SelectLabel>}
            {group.items.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                <CategoryBadge category={category} />
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
