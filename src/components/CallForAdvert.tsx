"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import type { House } from "@/lib/adRotation";

/** Opens the Contact us form with "Advertising" already picked. */
const HREF = "/contact#advertising";

type Text = { x: number; y: number; size: number };
type Layout = {
  anchor: "start" | "middle";
  title: (Text & { lines: string[] })[];
  dims: Text;
  /** Button: x, y, width, height, text size. */
  button: [number, number, number, number, number];
};

const LAYOUTS: Record<string, Layout> = {
  "970x90": {
    anchor: "start",
    title: [{ x: 40, y: 60, size: 42, lines: ["ADVERTISE HERE"] }],
    dims: { x: 455, y: 53, size: 22 },
    button: [748, 21, 184, 48, 18],
  },
  "728x90": {
    anchor: "start",
    title: [{ x: 30, y: 58, size: 36, lines: ["ADVERTISE HERE"] }],
    dims: { x: 372, y: 52, size: 19 },
    button: [540, 22, 160, 46, 16],
  },
  "560x150": {
    anchor: "start",
    title: [{ x: 34, y: 78, size: 38, lines: ["ADVERTISE HERE"] }],
    dims: { x: 34, y: 112, size: 19 },
    button: [380, 52, 148, 46, 15],
  },
  "560x300": {
    anchor: "middle",
    title: [{ x: 280, y: 128, size: 54, lines: ["ADVERTISE HERE"] }],
    dims: { x: 280, y: 166, size: 23 },
    button: [183, 196, 194, 52, 18],
  },
  "300x250": {
    anchor: "middle",
    title: [{ x: 150, y: 82, size: 41, lines: ["ADVERTISE", "HERE"] }],
    dims: { x: 150, y: 156, size: 19 },
    button: [68, 178, 164, 44, 16],
  },
  "300x600": {
    anchor: "middle",
    title: [{ x: 150, y: 236, size: 43, lines: ["ADVERTISE", "HERE"] }],
    dims: { x: 150, y: 324, size: 22 },
    button: [58, 364, 184, 52, 18],
  },
  "320x100": {
    anchor: "start",
    title: [{ x: 20, y: 36, size: 23, lines: ["ADVERTISE", "HERE"] }],
    dims: { x: 20, y: 80, size: 13 },
    button: [180, 31, 122, 38, 13],
  },
  "300x100": {
    anchor: "start",
    title: [{ x: 18, y: 36, size: 22.5, lines: ["ADVERTISE", "HERE"] }],
    dims: { x: 18, y: 80, size: 13 },
    button: [166, 31, 118, 38, 12.5],
  },
};

export const isCallSize = (size: string) => size in LAYOUTS;

/** InfoPype's own banner for selling a space: "ADVERTISE HERE · 728 × 90 · Contact us now". */
export function CallBanner({ size }: { size: string }) {
  const l = LAYOUTS[size];
  if (!l) return null;
  const [w, h] = size.split("x").map(Number);
  const [bx, by, bw, bh, bs] = l.button;
  return (
    <Link
      href={HREF}
      aria-label={`Advertise here, ${w} by ${h}. Contact us now`}
      className="group/call mx-auto block w-full overflow-hidden rounded-md"
      style={{ maxWidth: w }}
    >
      <svg
        viewBox={`0 0 ${w} ${h}`}
        aria-hidden
        className="block h-auto w-full"
      >
        <rect width={w} height={h} className="fill-ink" />
        {/* The dashed line of an empty space waiting for an advert */}
        <rect
          x={7}
          y={7}
          width={w - 14}
          height={h - 14}
          rx={5}
          fill="none"
          strokeWidth={1.5}
          strokeDasharray="7 6"
          className="stroke-orange"
        />
        {l.title.map((t) =>
          t.lines.map((line, i) => (
            <text
              key={line}
              x={t.x}
              y={t.y + i * t.size * 0.98}
              fontSize={t.size}
              textAnchor={l.anchor}
              letterSpacing="-0.02em"
              className="fill-white font-display font-extrabold"
            >
              {line}
            </text>
          )),
        )}
        <text
          x={l.dims.x}
          y={l.dims.y}
          fontSize={l.dims.size}
          textAnchor={l.anchor}
          className="fill-orange font-semibold tabular-nums"
        >
          {w} × {h}
        </text>
        <rect
          x={bx}
          y={by}
          width={bw}
          height={bh}
          rx={6}
          className="fill-orange transition-colors group-hover/call:fill-white"
        />
        <text
          x={bx + bw / 2}
          y={by + bh / 2 + bs * 0.36}
          fontSize={bs}
          textAnchor="middle"
          className="fill-ink font-bold"
        >
          Contact us now
        </text>
      </svg>
    </Link>
  );
}

const lastShown = (key: string) => {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
};

/**
 * An ad space with no advert in it: the banner shows for a few seconds once the reader can see it,
 * folds away, and comes back after some minutes (remembered per space, across pages).
 */
export function EmptySpaceCall({
  placement,
  house,
  className = "",
}: {
  placement: string;
  house: House;
  className?: string;
}) {
  const [stage, setStage] = useState<"off" | "on" | "closing">("off");
  const box = useRef<HTMLDivElement>(null);
  const key = `ip_call_${placement}`;
  const every = house.everyMinutes * 60_000;

  // Hidden: wait until it is due again.
  useEffect(() => {
    if (stage !== "off") return;
    const wait = Math.max(0, lastShown(key) + every - Date.now());
    const t = window.setTimeout(() => setStage("on"), Math.min(wait, every));
    return () => window.clearTimeout(t);
  }, [stage, key, every]);

  // Showing: its seconds only run while the reader can see it.
  useEffect(() => {
    const el = box.current;
    if (stage !== "on" || !el) return;
    let left = house.emptySeconds * 1000;
    let since = 0;
    let timer = 0;
    let inView = false;
    const update = () => {
      const seen = inView && document.visibilityState === "visible";
      if (seen && !since) {
        since = Date.now();
        try {
          localStorage.setItem(key, String(since));
        } catch {}
        timer = window.setTimeout(() => setStage("closing"), left);
      } else if (!seen && since) {
        window.clearTimeout(timer);
        left = Math.max(0, left - (Date.now() - since));
        since = 0;
      }
    };
    const io = new IntersectionObserver(
      ([e]) => ((inView = e.isIntersecting), update()),
      { threshold: 0.5 },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [stage, key, house.emptySeconds]);

  // Folding away, so the page closes up gently instead of jumping.
  useEffect(() => {
    if (stage !== "closing") return;
    const t = window.setTimeout(() => setStage("off"), 500);
    return () => window.clearTimeout(t);
  }, [stage]);

  if (stage === "off") return null;
  return (
    <div
      className={`grid transition-[grid-template-rows,opacity] duration-500 motion-reduce:transition-none ${stage === "on" ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
    >
      <div className="min-h-0 overflow-hidden">
        <aside
          ref={box}
          aria-label="Advertise with InfoPype"
          className={`ad-turn ${className}`}
        >
          <CallBanner size={house.sizes[0]} />
        </aside>
      </div>
    </div>
  );
}
