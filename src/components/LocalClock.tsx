"use client";

import { useEffect, useState } from "react";

import { Clock } from "./icons";

const timeOf = (d: Date) =>
  d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

/**
 * The reader's own time (their device's clock and time zone), ticking over on the minute.
 * Worked out in the browser only, so cached pages never show the server's time.
 */
export function LocalClock({ className = "" }: { className?: string }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const d = new Date();
      setNow(d);
      // Next update just after the minute changes.
      timer = setTimeout(
        tick,
        60_000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50,
      );
    };
    tick();
    // Phones pause timers in background tabs: catch up when the reader comes back.
    const back = () =>
      document.visibilityState === "visible" && (clearTimeout(timer), tick());
    document.addEventListener("visibilitychange", back);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, []);

  const [hm, ampm] = now ? timeOf(now).split(" ") : ["", ""];
  return (
    <div
      className={`flex h-10 min-w-[118px] items-center justify-center gap-2 rounded-md border border-line px-3 text-ink ${className}`}
      title={
        now
          ? now.toLocaleString(undefined, {
              dateStyle: "full",
              timeStyle: "short",
            })
          : undefined
      }
    >
      <Clock size={15} className="text-orange" />
      <time
        dateTime={now?.toISOString()}
        suppressHydrationWarning
        className="text-[15px] font-semibold tabular-nums"
      >
        {now ? (
          <>
            {hm}{" "}
            <span className="text-[11px] font-bold text-muted">{ampm}</span>
          </>
        ) : (
          "\u00a0"
        )}
      </time>
      <span className="sr-only">your local time</span>
    </div>
  );
}
