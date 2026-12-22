"use client";

import { cn } from "cn";
import { AnimatePresence, m, useInView, useReducedMotion } from "motion/react";
import { Ban, Check, Hourglass, PencilLine, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CategorySwatch } from "@/components/ledger/category-badge";
import { NumberTicker } from "@/components/motion/number-ticker";
import { springs } from "@/components/motion/springs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Trace, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@/components/ui/trace";

// A fixed locale, so the server render and the browser agree on every figure.
const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const money = (value: number) => inr.format(value);

interface DemoCategory {
  name: string;
  icon: string;
  color: string;
}

const CLOUD: DemoCategory = { name: "Cloud infrastructure", icon: "laptop", color: "#3182CE" };
const CHOICES: DemoCategory[] = [
  CLOUD,
  { name: "Software", icon: "repeat", color: "#5A67D8" },
  { name: "Business costs", icon: "briefcase", color: "#2F855A" },
];

const RECEIPT = {
  merchant: "Amazon Web Services",
  number: "INV-2041-88",
  lines: [
    ["EC2 instances", 3120],
    ["S3 storage", 980],
    ["Data transfer", 400],
  ] as const,
  total: 4500,
};

const BUDGET = { name: "Cloud & tools", limit: 12000, before: 5760, alertAt: 80 };
const after = BUDGET.before + RECEIPT.total;

interface Row {
  id: string;
  name: string;
  when: string;
  amount: number;
  category: DemoCategory | null;
  /** Rows the approval would move. */
  waiting?: boolean;
}

const EARLIER: Row[] = [
  { id: "vercel", name: "Vercel", when: "Earlier this month", amount: 1650, category: CLOUD },
  { id: "aws-nov", name: "Amazon Web Services", when: "Last month", amount: 4380, category: null, waiting: true },
  { id: "aws-oct", name: "Amazon Web Services", when: "2 months ago", amount: 4110, category: null, waiting: true },
];

/**
 * 0 waiting to be seen, 1 reading, 2 read, 3 added to the ledger,
 * 4 budget updated, 5 approval waiting, 6 decided.
 */
type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6;
const PAUSES: Partial<Record<Step, number>> = { 0: 600, 1: 1400, 2: 700, 3: 800, 4: 1100 };

type Decision = { type: "approve"; to: DemoCategory } | { type: "reject" };

/**
 * The hero's one orchestrated moment: a receipt is read, an expense lands in
 * the ledger, the budget moves past its alert, and a bulk change waits for
 * the visitor. Approve, Edit and Reject work; Replay runs it again.
 */
export function HeroDemo() {
  const frame = useRef<HTMLDivElement>(null);
  const seen = useInView(frame, { once: true, amount: 0.35 });
  const reduce = useReducedMotion();
  const [step, setStep] = useState<Step>(0);
  const [run, setRun] = useState(0);
  const [decision, setDecision] = useState<Decision | null>(null);

  // People who ask for less motion get the finished scene, still interactive.
  const shown: Step = reduce && step < 5 && seen ? 5 : step;

  useEffect(() => {
    if (!seen || reduce) return;
    const pause = PAUSES[step];
    if (pause === undefined) return;
    const timer = setTimeout(() => setStep((step + 1) as Step), pause);
    return () => clearTimeout(timer);
  }, [seen, reduce, step, run]);

  function replay() {
    setDecision(null);
    setStep(0);
    setRun((count) => count + 1);
  }

  function decide(next: Decision) {
    setDecision(next);
    setStep(6);
  }

  const rows: Row[] = EARLIER.map((row) =>
    row.waiting && decision?.type === "approve" ? { ...row, category: decision.to, waiting: false } : row,
  );
  const spent = shown >= 4 ? after : BUDGET.before;
  const used = (spent / BUDGET.limit) * 100;
  const alert = used >= BUDGET.alertAt;

  return (
    <div
      ref={frame}
      role="region"
      aria-label="Product preview: the assistant reads a receipt"
      className="overflow-hidden rounded-2xl border bg-card text-sm shadow-[0_1px_0_0_var(--border),0_24px_48px_-24px_color-mix(in_oklab,var(--foreground)_18%,transparent)]"
    >
      <div className="flex h-11 items-center justify-between border-b px-4">
        <p className="font-medium">Assistant</p>
        <Button
          variant="ghost"
          size="sm"
          onClick={replay}
          className={cn("transition-opacity", shown < 5 && "pointer-events-none opacity-0")}
          tabIndex={shown < 5 ? -1 : 0}
        >
          <RotateCcw data-icon="inline-start" />
          Replay
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.25fr)_minmax(0,1fr)] lg:divide-x">
        {/* The receipt */}
        <div className="border-b bg-muted/40 p-5 lg:border-b-0 lg:p-6">
          <p className="mx-auto mb-2 max-w-72 text-xs text-muted-foreground lg:max-w-none">Uploaded receipt</p>
          <Receipt step={shown} />
        </div>

        {/* What the assistant did, and the ledger it wrote to */}
        <div className="flex flex-col gap-5 border-b p-5 lg:border-b-0 lg:p-6">
          <Trace className="gap-2">
            <StepLine visible={shown >= 1} running={shown === 1} title={shown === 1 ? "Reading the receipt" : "Read the receipt"} detail={`${RECEIPT.merchant}, ${money(RECEIPT.total)}`} showDetail={shown >= 2} />
            <StepLine visible={shown >= 3} title="Added an expense" detail={CLOUD.name} showDetail />
            <StepLine visible={shown >= 4} title={`Checked ${BUDGET.name}`} detail={`${Math.round((after / BUDGET.limit) * 100)}% used`} showDetail />
            <DecisionLine step={shown} decision={decision} />
          </Trace>

          <div className="flex flex-col">
            <p className="mb-1 text-xs text-muted-foreground">Ledger</p>
            <ul className="flex flex-col divide-y">
              <AnimatePresence initial={false}>
                {shown >= 3 && (
                  <m.li
                    key="new"
                    initial={{ opacity: 0, y: -8, backgroundColor: "color-mix(in oklab, var(--primary) 10%, transparent)" }}
                    animate={{ opacity: 1, y: 0, backgroundColor: "color-mix(in oklab, var(--primary) 0%, transparent)" }}
                    transition={{ ...springs.gentle, backgroundColor: { duration: 1.6 } }}
                    className="-mx-2 rounded-md px-2"
                  >
                    <LedgerRow row={{ id: "new", name: RECEIPT.merchant, when: "Today", amount: RECEIPT.total, category: CLOUD }} note="Added by assistant" />
                  </m.li>
                )}
              </AnimatePresence>
              {rows.map((row) => (
                <li key={row.id} className="-mx-2 px-2">
                  <LedgerRow row={row} highlight={shown === 5 && row.waiting} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* The budget it moved, and the change it wants to make */}
        <div className="flex flex-col gap-5 p-5 lg:p-6">
          <div className="rounded-xl border p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{BUDGET.name}</p>
                <p className="text-xs text-muted-foreground">Monthly budget</p>
              </div>
              <AnimatePresence initial={false}>
                {alert && (
                  <m.span initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={springs.snappy}>
                    <Badge variant="outline" className="border-attention/40 text-attention">
                      Reached {BUDGET.alertAt}%
                    </Badge>
                  </m.span>
                )}
              </AnimatePresence>
            </div>
            <p className="mt-3 tabular">
              <NumberTicker value={spent} format={money} className="text-xl font-semibold tracking-tight" />
              <span className="text-muted-foreground"> of {money(BUDGET.limit)}</span>
            </p>
            <div className="mt-3 h-2 rounded-full bg-muted" aria-hidden>
              <m.div
                className={cn("h-full rounded-full transition-colors duration-500", alert ? "bg-attention" : "bg-primary")}
                initial={false}
                animate={{ width: `${used}%` }}
                transition={springs.gentle}
              />
            </div>
          </div>

          <AnimatePresence initial={false}>
            {shown >= 5 && (
              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={springs.gentle}
              >
                <ApprovalPreview decision={decision} onDecide={decide} />
              </m.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Receipt({ step }: { step: Step }) {
  const read = step >= 2;
  return (
    <div className="relative mx-auto max-w-72 overflow-hidden rounded-md border bg-background p-4 shadow-sm lg:max-w-none">
      <div className="flex items-baseline justify-between gap-2">
        <p className={cn("rounded-sm font-semibold transition-colors duration-500", read && "bg-primary/10")}>
          {RECEIPT.merchant}
        </p>
      </div>
      <p className="text-xs text-muted-foreground">Invoice {RECEIPT.number}</p>
      <dl className="mt-4 flex flex-col gap-1.5 text-xs tabular">
        {RECEIPT.lines.map(([label, amount]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd>{money(amount)}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex justify-between gap-3 border-t border-dashed pt-3 font-medium tabular">
        <span>Total</span>
        <span className={cn("rounded-sm transition-colors duration-500", read && "bg-primary/10")}>{money(RECEIPT.total)}</span>
      </div>
      <AnimatePresence>
        {step === 1 && (
          <m.span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-linear-to-b from-transparent via-primary/15 to-transparent"
            initial={{ y: "-100%" }}
            animate={{ y: "520%" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function StepLine({
  visible,
  running = false,
  title,
  detail,
  showDetail,
}: {
  visible: boolean;
  running?: boolean;
  title: string;
  detail: string;
  showDetail: boolean;
}) {
  return (
    <AnimatePresence initial={false}>
      {visible && (
        <m.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={springs.gentle}>
          <TraceLine status={running ? "running" : undefined}>
            <TraceIcon>{running ? <Spinner /> : <Check />}</TraceIcon>
            <TraceTitle className="shrink-0">{title}</TraceTitle>
            {showDetail && <TraceDescription className="min-w-0 shrink truncate">{detail}</TraceDescription>}
          </TraceLine>
        </m.div>
      )}
    </AnimatePresence>
  );
}

function DecisionLine({ step, decision }: { step: Step; decision: Decision | null }) {
  if (step < 5) return null;
  const [icon, title, detail] =
    decision === null
      ? [<Hourglass key="i" />, "Waiting for your approval", "2 earlier charges"]
      : decision.type === "approve"
        ? [<Check key="i" />, "Recategorized", `2 moved to ${decision.to.name}`]
        : [<Ban key="i" />, "Left as they were", "You said no"];
  return (
    <m.div key={title} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={springs.gentle}>
      <TraceLine status={decision === null ? "pending" : undefined}>
        <TraceIcon>{icon}</TraceIcon>
        <TraceTitle className="shrink-0">{title}</TraceTitle>
        <TraceDescription className="min-w-0 shrink truncate">{detail}</TraceDescription>
      </TraceLine>
    </m.div>
  );
}

function LedgerRow({ row, note, highlight = false }: { row: Row; note?: string; highlight?: boolean }) {
  return (
    <div className="flex items-center gap-3 py-2">
      {row.category ? (
        <CategorySwatch category={row.category} className="size-7 rounded-md [&_svg]:size-3.5" />
      ) : (
        <span aria-hidden className="size-7 shrink-0 rounded-md border border-dashed" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{row.name}</p>
        <p className={cn("truncate text-xs text-muted-foreground transition-colors", highlight && "text-attention")}>
          {row.when}, {note ?? row.category?.name ?? "Uncategorized"}
        </p>
      </div>
      <span className="tabular font-medium">−{money(row.amount)}</span>
    </div>
  );
}

function ApprovalPreview({
  decision,
  onDecide,
}: {
  decision: Decision | null;
  onDecide: (decision: Decision) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [choice, setChoice] = useState<DemoCategory>(CLOUD);
  const pending = decision === null;

  return (
    <div className={cn("rounded-xl border bg-card", pending && "border-attention/50 ring-1 ring-attention/30")}>
      <div className="flex items-start justify-between gap-3 p-4">
        <div>
          <p className="font-medium">Move 2 earlier AWS charges to {pending ? choice.name : decision.type === "approve" ? decision.to.name : CLOUD.name}?</p>
          <p className="mt-0.5 text-muted-foreground">{money(4380 + 4110)} in all, from the last two months.</p>
        </div>
        <Badge variant="secondary" className="shrink-0">Bulk change</Badge>
      </div>
      <div className="border-t bg-muted/40 px-4 py-3">
        {!pending ? (
          <p className="flex items-center gap-1.5 text-muted-foreground">
            {decision.type === "approve" ? (
              <>
                {decision.to === CLOUD ? <Check className="size-4" /> : <PencilLine className="size-4" />}
                {decision.to === CLOUD ? "Approved" : `Approved with your change: ${decision.to.name}`}
              </>
            ) : (
              <>
                <Ban className="size-4" /> Rejected. Nothing changed.
              </>
            )}
          </p>
        ) : editing ? (
          <div className="flex flex-col gap-3">
            <div role="radiogroup" aria-label="Move them to" className="flex flex-wrap gap-1.5">
              {CHOICES.map((option) => (
                <button
                  key={option.name}
                  type="button"
                  role="radio"
                  aria-checked={option === choice}
                  onClick={() => setChoice(option)}
                  className="flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 aria-checked:border-primary aria-checked:bg-primary/10"
                >
                  <CategorySwatch category={option} className="size-4 rounded-[4px] [&_svg]:size-2.5" />
                  {option.name}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={() => onDecide({ type: "approve", to: choice })}>
                Approve with changes
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => onDecide({ type: "reject" })}>
              Reject
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              Edit
            </Button>
            <Button size="sm" onClick={() => onDecide({ type: "approve", to: CLOUD })}>
              Approve
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
