import { api } from "@/lib/api/client";
import type {
  CashFlow,
  CashFlowRange,
  SpendingSummary,
  SpendingSummaryQuery,
} from "@/lib/contracts/analytics";

export const analyticsApi = {
  cashFlow: (range: CashFlowRange) =>
    api<CashFlow>(`/api/analytics/cash-flow?range=${range}`),
  spending: (query: Partial<SpendingSummaryQuery>) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) search.set(key, String(value));
    }
    return api<SpendingSummary>(`/api/analytics/spending?${search}`);
  },
};
