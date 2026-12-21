"use client";

import { cn } from "cn";
import { AnimatePresence, LayoutGroup, m } from "motion/react";
import { Ban, Check, Clock, FileUp, Hand, RotateCcw, Search, Undo2, type LucideIcon } from "lucide-react";
import { useId, useState } from "react";
import { CategorySwatch } from "@/components/ledger/category-badge";
import { Reveal, RevealItem } from "@/components/motion/reveal";
import { SlidingPill } from "@/components/motion/sliding-pill";
import { springs } from "@/components/motion/springs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const money = (value: number) => inr.format(value);

/** Four things Spendify does, each shown as a small piece of working UI. */
export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="mx-auto max-w-7xl scroll-mt-20 px-6 pt-24 sm:pt-32 lg:px-10">
      <div className="max-w-2xl">
        <h2 id="features-title" className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Less bookkeeping, same control
        </h2>
        <p className="mt-4 text-lg text-pretty text-muted-foreground">
          The assistant does the typing and the filing. You keep the decisions that matter.
        </p>
      </div>
      <Reveal className="mt-12 grid gap-4 lg:grid-cols-6">
        <RevealItem className="lg:col-span-4">
          <Cell title="Write it the way you'd say it" body="A sentence becomes a dated, categorized transaction. Ask how a budget is doing and get the numbers back.">
            <LoggingDemo />
          </Cell>
        </RevealItem>
        <RevealItem className="lg:col-span-2">
          <Cell title="See the month end coming" body="Every budget projects where spending lands at today's pace, so the warning comes before the limit.">
            <ForecastDemo />
          </Cell>
        </RevealItem>
        <RevealItem className="lg:col-span-2">
          <Cell title="Bulk changes wait for you" body="Single edits happen right away, with Undo. Anything that touches many rows, or deletes, asks first.">
            <ApprovalDemo />
          </Cell>
        </RevealItem>
        <RevealItem className="lg:col-span-4">
          <Cell
            title="Drop in receipts and statements"
            badge="In development"
            body="Upload a PDF or a photo and it's read into transactions, matched against your ledger so nothing is counted twice."
          >
            <ReceiptsDemo />
          </Cell>
        </RevealItem>
      </Reveal>
    </section>
  );
}

function Cell({
  title,
  body,
  badge,
  children,
}: {
  title: string;
  body: string;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="flex h-full flex-col gap-6 rounded-xl border bg-card p-6">
      <div>
        <h3 className="flex flex-wrap items-center gap-2 text-lg font-semibold tracking-tight">
          {title}
          {badge && (
            <Badge variant="outline" className="font-normal text-muted-foreground">
              {badge}
            </Badge>
          )}
        </h3>
        <p className="mt-1.5 max-w-prose text-pretty text-muted-foreground">{body}</p>
      </div>
      <div className="flex flex-1 flex-col justify-end">{children}</div>
    </article>
  );
}

// ── natural-language logging ────────────────────────────────────────────────

interface Example {
  label: string;
  said: string;
  type: "Expense" | "Income";
  amount: number;
  merchant: string;
  when: string;
  category: { name: string; icon: string; color: string };
}

const EXAMPLES: Example[] = [
  {
    label: "Coffee",
    said: "1,250 at Blue Tokai yesterday",
    type: "Expense",
    amount: 1250,
    merchant: "Blue Tokai",
    when: "Yesterday",
    category: { name: "Dining", icon: "coffee", color: "#DD6B20" },
  },
  {
    label: "Client payment",
    said: "Acme paid the October invoice, 85,000",
    type: "Income",
    amount: 85000,
    merchant: "Acme",
    when: "Today",
    category: { name: "Freelance", icon: "laptop", color: "#2B6CB0" },
  },
  {
    label: "Subscription",
    said: "Figma renewal 1,900 on the 3rd",
    type: "Expense",
    amount: 1900,
    merchant: "Figma",
    when: "The 3rd of this month",
    category: { name: "Subscriptions", icon: "repeat", color: "#5A67D8" },
  },
];

function LoggingDemo() {
  const [index, setIndex] = useState(0);
  const example = EXAMPLES[index];
  return (
    <div className="flex flex-col gap-4">
      <LayoutGroup id="logging-examples">
        <div role="radiogroup" aria-label="Example" className="flex w-fit flex-wrap gap-0.5 rounded-lg border bg-muted/60 p-0.5">
          {EXAMPLES.map((item, i) => (
            <button
              key={item.label}
              type="button"
              role="radio"
              aria-checked={i === index}
              onClick={() => setIndex(i)}
              className="relative isolate h-7 rounded-md px-2.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 aria-checked:text-foreground"
            >
              {i === index && <SlidingPill layoutId="logging-pill" className="bg-card shadow-[0_0_0_1px_var(--border)]" />}
              {item.label}
            </button>
          ))}
        </div>
      </LayoutGroup>
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-center">
        <AnimatePresence mode="wait" initial={false}>
          <m.p
            key={`said-${index}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="w-fit max-w-full self-start rounded-2xl rounded-br-md bg-primary/10 px-3.5 py-2 text-[0.9375rem] md:justify-self-end"
          >
            {example.said}
          </m.p>
        </AnimatePresence>
        <AnimatePresence mode="wait" initial={false}>
          <m.dl
            key={`row-${index}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ ...springs.gentle, opacity: { duration: 0.15 } }}
            className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg border bg-background p-4 text-sm"
          >
            <dt className="text-muted-foreground">Type</dt>
            <dd>{example.type}</dd>
            <dt className="text-muted-foreground">Amount</dt>
            <dd className={cn("tabular font-medium", example.type === "Income" && "text-money-in")}>
              {example.type === "Income" ? "+" : "−"}
              {money(example.amount)}
            </dd>
            <dt className="text-muted-foreground">Merchant</dt>
            <dd>{example.merchant}</dd>
            <dt className="text-muted-foreground">Date</dt>
            <dd>{example.when}</dd>
            <dt className="text-muted-foreground">Category</dt>
            <dd className="flex items-center gap-1.5">
              <CategorySwatch category={example.category} className="size-5 rounded-[5px] [&_svg]:size-3" />
              {example.category.name}
            </dd>
          </m.dl>
        </AnimatePresence>
      </div>
    </div>
  );
}

// ── forecast ────────────────────────────────────────────────────────────────

const DAYS = 31;
const TODAY = 21;
const SPENT = 12600;
const LIMIT = 20000;
// A month of uneven days that adds up to SPENT by day 21.
const DAILY = [380, 0, 920, 410, 0, 650, 1510, 300, 0, 540, 1180, 260, 0, 1150, 470, 690, 0, 1930, 420, 760, 1030];
const RUNNING = DAILY.reduce<number[]>((totals, day) => [...totals, (totals.at(-1) ?? 0) + day], []);

function ForecastDemo() {
  const id = useId();
  const [pace, setPace] = useState(600);
  const projected = SPENT + pace * (DAYS - TODAY);
  const over = projected > LIMIT;
  const top = Math.max(LIMIT, projected) * 1.1;
  const width = 300;
  const height = 110;
  const x = (day: number) => (day / DAYS) * width;
  const y = (value: number) => height - (value / top) * height;
  const actual = RUNNING.map((total, i) => `${x(i + 1)},${y(total)}`).join(" ");

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className={cn("text-lg font-semibold tracking-tight transition-colors", over && "text-attention")}>
          At this pace, {money(projected)} by month end
        </p>
        <p className="text-sm text-muted-foreground">
          {over
            ? `${money(projected - LIMIT)} over the ${money(LIMIT)} budget`
            : `${money(LIMIT - projected)} under the ${money(LIMIT)} budget`}
        </p>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-28 w-full overflow-visible" role="img" aria-label={`Spending so far ${money(SPENT)} by day ${TODAY}, projected ${money(projected)} by day ${DAYS} against a ${money(LIMIT)} budget`}>
        <line x1={0} x2={width} y1={y(LIMIT)} y2={y(LIMIT)} className="stroke-muted-foreground/50" strokeWidth={1} strokeDasharray="3 4" />
        <text x={2} y={y(LIMIT) - 5} className="fill-muted-foreground text-[10px]">
          Budget
        </text>
        <polyline points={`0,${height} ${actual}`} fill="none" stroke="var(--chart-1)" strokeWidth={2} strokeLinejoin="round" />
        <m.line
          x1={x(TODAY)}
          y1={y(SPENT)}
          initial={false}
          animate={{ x2: x(DAYS), y2: y(projected) }}
          transition={springs.gentle}
          className={over ? "stroke-attention" : "stroke-(--chart-1)"}
          strokeWidth={2}
          strokeDasharray="4 4"
        />
        <circle cx={x(TODAY)} cy={y(SPENT)} r={4} fill="var(--chart-1)" stroke="var(--card)" strokeWidth={2} />
      </svg>
      <div className="flex flex-col gap-2">
        <div className="flex justify-between text-sm">
          <span id={`${id}-pace`} className="text-muted-foreground">
            Daily spending from here
          </span>
          <span className="tabular font-medium">{money(pace)}</span>
        </div>
        <Slider
          aria-labelledby={`${id}-pace`}
          value={[pace]}
          onValueChange={(value) => setPace(Array.isArray(value) ? value[0] : value)}
          min={200}
          max={1600}
          step={50}
        />
      </div>
    </div>
  );
}

// ── approvals ──────────────────────────────────────────────────────────────

const TIERS: { icon: LucideIcon; what: string; then: string; waits: boolean }[] = [
  { icon: Search, what: "Looks something up", then: "Answers", waits: false },
  { icon: Check, what: "Adds or edits one", then: "Does it, with Undo", waits: false },
  { icon: Hand, what: "Changes many at once", then: "Waits for you", waits: true },
  { icon: Ban, what: "Deletes", then: "Waits for you", waits: true },
];

function ApprovalDemo() {
  const [state, setState] = useState<"pending" | "approved" | "rejected">("pending");
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y rounded-lg border text-sm">
        {TIERS.map((tier) => (
          <li key={tier.what} className="flex items-center gap-2.5 px-3 py-2">
            <tier.icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1">{tier.what}</span>
            <span className={cn("shrink-0", tier.waits ? "font-medium text-attention" : "text-muted-foreground")}>{tier.then}</span>
          </li>
        ))}
      </ul>
      <div className={cn("rounded-lg border bg-background text-sm", state === "pending" && "border-attention/50 ring-1 ring-attention/30")}>
        <div className="flex items-start justify-between gap-2 p-3">
          <p className="font-medium">Delete 3 duplicate Uber rides?</p>
          <Badge variant="destructive" className="shrink-0">
            Delete
          </Badge>
        </div>
        <div className="flex min-h-11 items-center justify-end gap-2 border-t bg-muted/40 px-3 py-2">
          <AnimatePresence mode="wait" initial={false}>
            {state === "pending" ? (
              <m.div key="ask" className="flex gap-2" exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <Button variant="outline" size="sm" onClick={() => setState("rejected")}>
                  Reject
                </Button>
                <Button size="sm" onClick={() => setState("approved")}>
                  Approve
                </Button>
              </m.div>
            ) : (
              <m.div
                key="done"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={springs.gentle}
                className="flex w-full items-center justify-between gap-2"
              >
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  {state === "approved" ? <Check className="size-4" /> : <Ban className="size-4" />}
                  {state === "approved" ? "Deleted 3" : "Kept all 3"}
                </span>
                <Button variant="ghost" size="sm" onClick={() => setState("pending")}>
                  {state === "approved" ? <Undo2 data-icon="inline-start" /> : <RotateCcw data-icon="inline-start" />}
                  {state === "approved" ? "Undo" : "Ask again"}
                </Button>
              </m.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ── receipts (in development) ───────────────────────────────────────────────

const FILES: { name: string; status: string; icon: "done" | "reading" | "queued" }[] = [
  { name: "statement-november.pdf", status: "42 transactions, 3 already in your ledger", icon: "done" },
  { name: "aws-invoice-december.pdf", status: "Reading", icon: "reading" },
  { name: "cafe-receipt.jpg", status: "Queued", icon: "queued" },
  { name: "train-tickets.pdf", status: "Queued", icon: "queued" },
];

function ReceiptsDemo() {
  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]" aria-label="An example of uploads being read" role="img">
      <div className="flex h-full min-h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground">
        <FileUp aria-hidden className="size-5" />
        Drop PDFs or photos here
      </div>
      <ul className="flex flex-col divide-y rounded-lg border text-sm">
        {FILES.map((file) => (
          <li key={file.name} className="flex items-center gap-3 px-3 py-2.5">
            <span aria-hidden className="flex size-5 shrink-0 items-center justify-center text-muted-foreground">
              {file.icon === "done" ? (
                <Check className="size-4 text-money-in" />
              ) : file.icon === "reading" ? (
                <Spinner className="size-4" />
              ) : (
                <Clock className="size-4" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{file.name}</p>
              <p className="truncate text-xs text-muted-foreground">{file.status}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
