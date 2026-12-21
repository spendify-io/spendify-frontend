"use client";

import { cn } from "cn";
import { useId, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { NumberTicker } from "@/components/motion/number-ticker";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { CashFlow } from "@/lib/contracts/analytics";
import {
  formatCompactMoney,
  formatDay,
  formatMoney,
  formatMoneyValue,
  formatMonth,
  formatPeriod,
  formatShortDay,
} from "@/lib/format";

/** Spending is the brand blue and income the green, in both themes. */
const chartConfig = {
  expenseTotal: { label: "Spent", color: "var(--chart-1)" },
  incomeTotal: { label: "Income", color: "var(--chart-2)" },
} satisfies ChartConfig;

interface Row {
  date: string;
  /** The day or month itself, as the API sent it. */
  income: string;
  expense: string;
  incomeTotal: number;
  expenseTotal: number;
}

/** Running totals, so the lines end where the figures above them say. */
function runningTotals(flow: CashFlow): Row[] {
  let income = 0;
  let expense = 0;
  return flow.points.map((point) => {
    income += Number(point.income);
    expense += Number(point.expense);
    return {
      date: point.date,
      income: point.income,
      expense: point.expense,
      incomeTotal: income,
      expenseTotal: expense,
    };
  });
}

const percent = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 0 });

/** "+12% vs Nov 1 – Nov 21", named so the comparison is never a guess. */
function changeText(current: string, previous: string, period: string): string {
  const now = Number(current);
  const before = Number(previous);
  if (before === 0) return `Nothing in ${period}`;
  const change = (now - before) / before;
  if (Math.abs(change) < 0.005) return `Same as ${period}`;
  return `${change > 0 ? "+" : "−"}${percent.format(Math.abs(change))} vs ${period}`;
}

export function CashFlowPanel({ flow, refreshing }: { flow: CashFlow; refreshing: boolean }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const rows = useMemo(() => runningTotals(flow), [flow]);
  const { currency, totals, previous, interval } = flow;
  const previousPeriod = formatPeriod(previous.from, previous.to, interval);
  const money = useMemo(() => (value: number) => formatMoneyValue(value, currency), [currency]);
  const signedMoney = useMemo(
    () => (value: number) => (value > 0 ? `+${formatMoneyValue(value, currency)}` : formatMoneyValue(value, currency)),
    [currency],
  );
  const net = Number(totals.net);

  return (
    <Card className={cn("transition-opacity duration-200", refreshing && "opacity-70")} aria-busy={refreshing}>
      <CardContent className="flex flex-col gap-6">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="col-span-2 sm:col-span-1">
            <SeriesLabel color="var(--chart-1)">Spent</SeriesLabel>
            <dd className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
              <NumberTicker value={Number(totals.expense)} exact={formatMoney(totals.expense, currency)} format={money} />
            </dd>
            <dd className="mt-1 text-sm text-muted-foreground">
              {changeText(totals.expense, previous.expense, previousPeriod)}
            </dd>
          </div>
          <div>
            <SeriesLabel color="var(--chart-2)">Income</SeriesLabel>
            <dd className="mt-1 text-xl font-semibold tracking-tight">
              <NumberTicker value={Number(totals.income)} exact={formatMoney(totals.income, currency)} format={money} />
            </dd>
            <dd className="mt-1 text-sm text-muted-foreground">
              {changeText(totals.income, previous.income, previousPeriod)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Net</dt>
            <dd className="mt-1 text-xl font-semibold tracking-tight">
              <NumberTicker
                value={net}
                exact={net > 0 ? `+${formatMoney(totals.net, currency)}` : formatMoney(totals.net, currency)}
                format={signedMoney}
              />
            </dd>
            <dd className="mt-1 text-sm text-muted-foreground">
              {formatMoney(previous.net, currency)} in {previousPeriod}
            </dd>
          </div>
        </dl>

        {view === "chart" ? <CashFlowChart rows={rows} flow={flow} /> : <CashFlowTable rows={rows} flow={flow} />}

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <p>
            {view === "chart" ? "Running totals" : interval === "month" ? "Each month" : "Each day"},{" "}
            {formatPeriod(totals.from, totals.to, interval)}
            {flow.otherCurrencies.length > 0 && (
              <>
                . Not counted: {flow.otherCurrencies.map((other) => `${other.count} in ${other.currency}`).join(", ")}.
              </>
            )}
          </p>
          <Button variant="ghost" size="sm" onClick={() => setView(view === "chart" ? "table" : "chart")}>
            {view === "chart" ? "Show as table" : "Show as chart"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SeriesLabel({ color, children }: { color: string; children: string }) {
  return (
    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
      <span aria-hidden className="size-2.5 rounded-[3px]" style={{ backgroundColor: color }} />
      {children}
    </dt>
  );
}

function CashFlowChart({ rows, flow }: { rows: Row[]; flow: CashFlow }) {
  const fillId = useId().replace(/:/g, "");
  const tick = (date: string) => (flow.interval === "month" ? formatMonth(date, true) : formatShortDay(date));
  return (
    <ChartContainer
      config={chartConfig}
      className="aspect-auto h-56 w-full sm:h-64"
      aria-label={`Running totals of spending and income, ${formatPeriod(flow.totals.from, flow.totals.to, flow.interval)}`}
    >
      <AreaChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer>
        <defs>
          {(["incomeTotal", "expenseTotal"] as const).map((key) => (
            // The fill fades out downward, so where the two overlap stays light.
            <linearGradient key={key} id={`${fillId}-${key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={`var(--color-${key})`} stopOpacity={0.16} />
              <stop offset="100%" stopColor={`var(--color-${key})`} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={tick}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={28}
        />
        <YAxis
          tickFormatter={(value: number) => formatCompactMoney(value, flow.currency)}
          tickLine={false}
          axisLine={false}
          tickMargin={4}
          width={56}
          allowDecimals={false}
        />
        <ChartTooltip
          cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
          content={({ active, payload }) => (
            <CashFlowTooltip
              active={active}
              row={payload?.[0]?.payload as Row | undefined}
              flow={flow}
            />
          )}
        />
        {(["incomeTotal", "expenseTotal"] as const).map((key) => (
          <Area
            key={key}
            dataKey={key}
            type="monotone"
            stroke={`var(--color-${key})`}
            strokeWidth={2}
            fill={`url(#${fillId}-${key})`}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
            // Redrawing from zero on every refetch or resize is noise; the
            // figures above count to their new values instead.
            isAnimationActive={false}
          />
        ))}
      </AreaChart>
    </ChartContainer>
  );
}

function CashFlowTooltip({ active, row, flow }: { active?: boolean; row?: Row; flow: CashFlow }) {
  if (!active || !row) return null;
  const lines = [
    { label: "Spent", color: "var(--chart-1)", value: row.expense, total: row.expenseTotal },
    { label: "Income", color: "var(--chart-2)", value: row.income, total: row.incomeTotal },
  ];
  return (
    <div className="grid min-w-52 gap-2 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      <p className="font-medium">{flow.interval === "month" ? formatMonth(row.date) : formatDay(row.date)}</p>
      <table className="w-full tabular">
        <thead className="text-muted-foreground">
          <tr>
            <th className="sr-only">Series</th>
            <th className="pb-1 text-right font-normal">{flow.interval === "month" ? "That month" : "That day"}</th>
            <th className="pb-1 pl-3 text-right font-normal">So far</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.label}>
              <th className="py-0.5 pr-3 text-left font-normal">
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="size-2 rounded-[2px]" style={{ backgroundColor: line.color }} />
                  {line.label}
                </span>
              </th>
              <td className="text-right font-medium">{formatMoney(line.value, flow.currency)}</td>
              <td className="pl-3 text-right text-muted-foreground">{formatMoneyValue(line.total, flow.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CashFlowTable({ rows, flow }: { rows: Row[]; flow: CashFlow }) {
  // Newest first, the way a statement reads.
  const ordered = [...rows].reverse();
  return (
    <div className="max-h-64 overflow-auto rounded-lg border">
      <Table className="tabular">
        <TableHeader className="sticky top-0 bg-card">
          <TableRow>
            <TableHead>{flow.interval === "month" ? "Month" : "Day"}</TableHead>
            <TableHead className="text-right">Spent</TableHead>
            <TableHead className="text-right">Income</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ordered.map((row) => (
            <TableRow key={row.date}>
              <TableCell>{flow.interval === "month" ? formatMonth(row.date) : formatDay(row.date)}</TableCell>
              <TableCell className="text-right">{formatMoney(row.expense, flow.currency)}</TableCell>
              <TableCell className="text-right">{formatMoney(row.income, flow.currency)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
