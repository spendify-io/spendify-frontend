"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { analyticsApi } from "@/lib/api/analytics";
import type { CashFlowRange, SpendingSummaryQuery } from "@/lib/contracts/analytics";

export const analyticsKeys = {
  cashFlow: (range: CashFlowRange) => ["analytics", "cash-flow", range] as const,
  spending: (query: Partial<SpendingSummaryQuery>) => ["analytics", "spending", query] as const,
};

export function useCashFlow(range: CashFlowRange) {
  return useQuery({
    queryKey: analyticsKeys.cashFlow(range),
    queryFn: () => analyticsApi.cashFlow(range),
    // Keep the chart on screen while another range loads.
    placeholderData: keepPreviousData,
  });
}

export function useSpending(query: Partial<SpendingSummaryQuery>) {
  return useQuery({
    queryKey: analyticsKeys.spending(query),
    queryFn: () => analyticsApi.spending(query),
  });
}
