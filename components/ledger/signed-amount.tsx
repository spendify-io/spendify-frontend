import type { Transaction } from "@/lib/contracts/transactions";
import { formatMoney } from "@/lib/format";

/** Signed amount: money out as "−$42.50", money in as "+$900.00". */
export function SignedAmount({
  transaction,
}: {
  transaction: Pick<Transaction, "type" | "amount" | "currency">;
}) {
  const amount = formatMoney(transaction.amount, transaction.currency);
  if (transaction.type === "EXPENSE") return <span>−{amount}</span>;
  if (transaction.type === "INCOME") {
    return <span className="text-money-in">+{amount}</span>;
  }
  return <span className="text-muted-foreground">{amount}</span>;
}
