import type { PageContext } from "@/lib/contracts/agent";

export const MAX_MESSAGE = 4000;
const MAX_SELECTED = 500;
const ROUTE = /^\/[\w\-/]*$/;

/** Where the user is and what they selected, in the shape the API accepts. */
export function pageContext(pathname: string, selectedIds: readonly string[]): PageContext {
  return {
    route: ROUTE.test(pathname) ? pathname : "/dashboard",
    selectedIds: selectedIds.slice(0, MAX_SELECTED),
  };
}
