import { getFx } from "@/lib/fx";
import Link from "next/link";

const money = (n: number) =>
  n.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/** "₦1,392.27 / $1.00 / £0.78" in the header: what one US dollar is worth today. */
export async function FxRates({ className = "" }: { className?: string }) {
  const fx = await getFx();
  if (!fx) return null;
  const said = `Exchange rate${fx.date ? ` on ${fx.date}` : ""}: $1.00 = ₦${money(fx.ngn)} = £${money(fx.gbp)}`;
  return (
    <Link
      href="/daily-fx-rate"
      title={said}
      aria-label={`${said}. See daily FX rates`}
      className={`h-10 items-center gap-1.5 rounded-md bg-ink px-3 text-[13px] font-semibold whitespace-nowrap text-white tabular-nums ${className}`}
    >
      <span className="text-orange">₦{money(fx.ngn)}</span>
      <span aria-hidden className="text-white/35">
        /
      </span>
      <span>$1.00</span>
      <span aria-hidden className="text-white/35">
        /
      </span>
      <span>£{money(fx.gbp)}</span>
    </Link>
  );
}
