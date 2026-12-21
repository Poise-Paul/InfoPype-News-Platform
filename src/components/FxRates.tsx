import { getFx } from "@/lib/fx";

const money = (n: number) =>
  n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "₦1,392.27 / $1.00 / £0.78" in the header: what one US dollar is worth today. */
export async function FxRates({ className = "" }: { className?: string }) {
  const fx = await getFx();
  if (!fx) return null;
  const said = `Exchange rate${fx.date ? ` on ${fx.date}` : ""}: $1.00 = ₦${money(fx.ngn)} = £${money(fx.gbp)}`;
  return (
    <p
      title={said}
      aria-label={said}
      className={`h-10 items-center gap-1.5 rounded-md border border-line px-3 text-[13px] font-semibold whitespace-nowrap text-ink tabular-nums ${className}`}
    >
      <span className="text-orange">₦{money(fx.ngn)}</span>
      <span aria-hidden className="text-line">/</span>
      <span>$1.00</span>
      <span aria-hidden className="text-line">/</span>
      <span>£{money(fx.gbp)}</span>
    </p>
  );
}
