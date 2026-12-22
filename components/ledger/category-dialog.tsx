"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "cn";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { toast } from "@/components/ui/toast";
import { categoriesApi } from "@/lib/api/ledger";
import {
  type Category,
  CategoryColor,
  CategoryIcon,
  CategoryKind,
  CreateCategoryInput,
} from "@/lib/contracts/categories";
import { categoryColors, categoryIcons, iconLabel } from "@/lib/category-icons";
import { applyServerErrors } from "@/lib/form-errors";
import { CategorySelect } from "./category-select";

const CategoryForm = z.object({
  name: CreateCategoryInput.shape.name,
  kind: CategoryKind,
  /** "" for a top-level category. */
  parentId: z.string(),
  color: CategoryColor,
  icon: CategoryIcon,
});
type CategoryForm = z.infer<typeof CategoryForm>;

const FORM_FIELDS = ["name", "kind", "parentId", "color", "icon"] as const;

interface CategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The category to edit; null for a new one. */
  category: Category | null;
  /** Kind for a new category. */
  kind: CategoryKind;
  categories: Category[];
  onSaved: (category: Category, created: boolean) => void;
}

export function CategoryDialog({ open, onOpenChange, category, kind, categories, onSaved }: CategoryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{category ? "Edit category" : "New category"}</DialogTitle>
          <DialogDescription>
            {category ? "Rename it or change how it looks." : "Group transactions the way you think about them."}
          </DialogDescription>
        </DialogHeader>
        {open && (
          <CategoryFormBody
            key={category?.id ?? `new-${kind}`}
            category={category}
            kind={kind}
            categories={categories}
            onSaved={(saved, created) => {
              onSaved(saved, created);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CategoryFormBody({
  category,
  kind,
  categories,
  onSaved,
}: {
  category: Category | null;
  kind: CategoryKind;
  categories: Category[];
  onSaved: (category: Category, created: boolean) => void;
}) {
  const form = useForm<CategoryForm>({
    resolver: zodResolver(CategoryForm),
    defaultValues: {
      name: category?.name ?? "",
      kind: category?.kind ?? kind,
      parentId: category?.parentId ?? "",
      color: category?.color ?? categoryColors[4].value,
      icon: category?.icon ?? "receipt",
    },
  });
  const chosenKind = useWatch({ control: form.control, name: "kind" });
  const hasChildren = category ? categories.some((c) => c.parentId === category.id) : false;
  // Parents are live top-level categories of the same kind.
  const parents = categories.filter(
    (c) => c.kind === chosenKind && !c.parentId && !c.archivedAt && c.id !== category?.id,
  );

  async function onSubmit(values: CategoryForm) {
    try {
      if (category) {
        const saved = await categoriesApi.update(category.id, {
          name: values.name,
          parentId: values.parentId || null,
          color: values.color,
          icon: values.icon,
        });
        onSaved(saved, false);
      } else {
        const saved = await categoriesApi.create({
          name: values.name,
          kind: values.kind,
          parentId: values.parentId || undefined,
          color: values.color,
          icon: values.icon,
        });
        onSaved(saved, true);
      }
    } catch (error) {
      const leftover = applyServerErrors(error, form.setError, FORM_FIELDS);
      if (leftover) toast.add({ type: "error", title: "Couldn't save the category", description: leftover });
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="category-name">Name</FieldLabel>
              <Input {...field} id="category-name" autoComplete="off" placeholder="Pets" aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {!category && (
          <Controller
            name="kind"
            control={form.control}
            render={({ field }) => (
              <Field>
                <FieldLabel id="category-kind-label">For</FieldLabel>
                <ToggleGroup
                  aria-labelledby="category-kind-label"
                  variant="outline"
                  spacing={0}
                  className="w-full"
                  value={[field.value]}
                  onValueChange={(value) => {
                    const next = value[0] as CategoryKind | undefined;
                    if (!next) return;
                    field.onChange(next);
                    form.setValue("parentId", "");
                  }}
                >
                  <ToggleGroupItem value="EXPENSE" className="flex-1">
                    Expenses
                  </ToggleGroupItem>
                  <ToggleGroupItem value="INCOME" className="flex-1">
                    Income
                  </ToggleGroupItem>
                </ToggleGroup>
              </Field>
            )}
          />
        )}
        {!hasChildren && (
          <Controller
            name="parentId"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="category-parent">Inside</FieldLabel>
                <CategorySelect
                  id="category-parent"
                  value={field.value || null}
                  onValueChange={(id) => field.onChange(id ?? "")}
                  categories={parents}
                  noneLabel="Nothing (top level)"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        )}
        <Controller
          name="color"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel id="category-color-label">Color</FieldLabel>
              <ToggleGroup
                aria-labelledby="category-color-label"
                spacing={1}
                className="flex-wrap"
                value={[field.value]}
                onValueChange={(value) => value[0] && field.onChange(value[0])}
              >
                {categoryColors.map((color) => (
                  <ToggleGroupItem
                    key={color.value}
                    value={color.value}
                    aria-label={color.name}
                    className="size-8 min-w-0 rounded-full p-0 data-pressed:ring-2 data-pressed:ring-ring data-pressed:ring-offset-2 data-pressed:ring-offset-background"
                  >
                    <span aria-hidden className="size-5 rounded-full" style={{ backgroundColor: color.value }} />
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Field>
          )}
        />
        <IconField control={form.control} />
        <DialogFooter>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Spinner data-icon="inline-start" />}
            {category ? "Save changes" : "Create category"}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}

function IconField({ control }: { control: ReturnType<typeof useForm<CategoryForm>>["control"] }) {
  const color = useWatch({ control, name: "color" });
  return (
    <Controller
      name="icon"
      control={control}
      render={({ field }) => (
        <Field>
          <FieldLabel id="category-icon-label">Icon</FieldLabel>
          <ToggleGroup
            aria-labelledby="category-icon-label"
            spacing={1}
            className="flex-wrap"
            value={[field.value]}
            onValueChange={(value) => value[0] && field.onChange(value[0])}
          >
            {Object.entries(categoryIcons).map(([name, Icon]) => (
              <ToggleGroupItem
                key={name}
                value={name}
                aria-label={iconLabel(name)}
                className={cn("size-8 min-w-0 p-0", "data-pressed:bg-accent")}
                style={field.value === name ? { color } : undefined}
              >
                <Icon />
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
      )}
    />
  );
}
