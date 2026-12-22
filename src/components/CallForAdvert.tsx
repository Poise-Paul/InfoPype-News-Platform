"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import type { House } from "@/lib/adRotation";

/** Opens the Contact us form with "Advertising" already picked. */
const HREF = "/contact#advertising";

type Text = { x: number; y: number; size: number };
type Layout = {
  /** What this size is called, after its measurements. */
  name: string;
  anchor: "start" | "middle";
  title: Text & { lines: string[] };
  dims: Text;
  /** Button: x, y, width, height, text size. */
  button: [number, number, number, number, number];
};

const LAYOUTS: Record<string, Layout> = {
  "970x90": {
    name: "Long banner",
    anchor: "middle",
    title: { x: 485, y: 45, size: 30, lines: ["Advertise here"] },
    dims: { x: 485, y: 68, size: 15 },
    button: [768, 24, 172, 42, 16],
  },
  "728x90": {
    name: "Leaderboard",
    anchor: "middle",
    title: { x: 364, y: 45, size: 28, lines: ["Advertise here"] },
    dims: { x: 364, y: 67, size: 14 },
    button: [554, 25, 148, 40, 15],
  },
  "560x150": {
    name: "Banner",
    anchor: "middle",
    title: { x: 280, y: 52, size: 31, lines: ["Advertise here"] },
    dims: { x: 280, y: 76, size: 15 },
    button: [206, 92, 148, 38, 14.5],
  },
  "560x300": {
    name: "Video",
    anchor: "middle",
    title: { x: 280, y: 130, size: 44, lines: ["Advertise here"] },
    dims: { x: 280, y: 162, size: 19 },
    button: [183, 194, 194, 52, 18],
  },
  "300x250": {
    name: "Box",
    anchor: "middle",
    title: { x: 150, y: 84, size: 35, lines: ["Advertise", "here"] },
    dims: { x: 150, y: 149, size: 16 },
    button: [68, 176, 164, 44, 16],
  },
  "300x600": {
    name: "Half page",
    anchor: "middle",
    title: { x: 150, y: 244, size: 38, lines: ["Advertise", "here"] },
    dims: { x: 150, y: 315, size: 17 },
    button: [58, 350, 184, 50, 17],
  },
  "320x100": {
    name: "Phone banner",
    anchor: "start",
    title: { x: 20, y: 38, size: 22, lines: ["Advertise", "here"] },
    dims: { x: 20, y: 80, size: 11.5 },
    button: [184, 31, 118, 38, 13],
  },
  "300x100": {
    name: "Phone banner",
    anchor: "start",
    title: { x: 18, y: 38, size: 22, lines: ["Advertise", "here"] },
    dims: { x: 18, y: 80, size: 11 },
    button: [170, 31, 114, 38, 12.5],
  },
};

export const isCallSize = (size: string) => size in LAYOUTS;

/**
 * InfoPype's own banner for selling a space: "Advertise here · 728 × 90 · Contact us now". Its letters
 * come in one by one and an orange wave passes through them (globals.css, .call-letter).
 */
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
        <rect
          x={0.75}
          y={0.75}
          width={w - 1.5}
          height={h - 1.5}
          rx={6}
          strokeWidth={1.5}
          strokeDasharray="5 4"
          className="fill-sand stroke-[#cdc3b8] transition-colors group-hover/call:stroke-orange"
        />
        {l.title.lines.map((line, i) => (
          <text
            key={line}
            x={l.title.x}
            y={l.title.y + i * l.title.size}
            fontSize={l.title.size}
            textAnchor={l.anchor}
            letterSpacing="-0.02em"
            className="fill-ink font-display font-bold"
          >
            {[...line].map((c, k) => (
              <tspan
                key={k}
                className="call-letter"
                style={{ animationDelay: `${(i * 9 + k) * 55}ms` }}
              >
                {c}
              </tspan>
            ))}
          </text>
        ))}
        <text
          x={l.dims.x}
          y={l.dims.y}
          fontSize={l.dims.size}
          textAnchor={l.anchor}
          className="call-late fill-[#6f655c] tabular-nums"
        >
          {w} × {h} · {l.name}
        </text>
        <g className="call-late">
          <rect
            x={bx}
            y={by}
            width={bw}
            height={bh}
            rx={bh / 2}
            className="fill-white stroke-line transition-colors group-hover/call:fill-orange group-hover/call:stroke-orange"
          />
          <text
            x={bx + bw / 2}
            y={by + bh / 2 + bs * 0.36}
            fontSize={bs}
            textAnchor="middle"
            className="fill-ink font-semibold"
          >
            Contact us now
          </text>
        </g>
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
