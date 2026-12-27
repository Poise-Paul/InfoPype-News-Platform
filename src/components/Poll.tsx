"use client";

import { useEffect, useState } from "react";

type Data = {
  id: number;
  question: string;
  voted: string | null;
  closed: boolean;
  options: { id: string; label: string; votes: number | null }[];
};

function visitorId() {
  try {
    let id = localStorage.getItem("ip_poll_vid");
    if (!id) {
      id = crypto.randomUUID().replace(/-/g, "");
      localStorage.setItem("ip_poll_vid", id);
    }
    return id;
  } catch {
    return "";
  }
}

const percent = (votes: number | null, total: number) =>
  total ? Math.round(((votes ?? 0) / total) * 100) : 0;

/** Splits text into lines that fit the given width. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

/** Draws the results as a picture and saves it as a PNG. */
function downloadPng(poll: Data, total: number) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const W = 1080;
  const pad = 70;
  const inner = W - pad * 2;
  const titleFont = "bold 52px Georgia, serif";
  const optionFont = "bold 34px Arial, sans-serif";

  ctx.font = titleFont;
  const title = wrap(ctx, poll.question, inner);
  ctx.font = optionFont;
  const rows = poll.options.map((o) => ({
    ...o,
    lines: wrap(ctx, o.label, inner - 180),
  }));
  const rowHeight = (lines: number) => 56 + lines * 42;

  canvas.width = W;
  canvas.height =
    pad * 2 +
    70 +
    title.length * 64 +
    rows.reduce((n, r) => n + rowHeight(r.lines.length) + 20, 0) +
    110;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, canvas.height);
  ctx.textBaseline = "top";

  let y = pad;
  ctx.fillStyle = "#f26a1b";
  ctx.font = "bold 36px Arial, sans-serif";
  ctx.fillText("InfoPype", pad, y);
  y += 70;

  ctx.fillStyle = "#161210";
  ctx.font = titleFont;
  for (const line of title) {
    ctx.fillText(line, pad, y);
    y += 64;
  }
  y += 20;

  ctx.font = optionFont;
  for (const r of rows) {
    const h = rowHeight(r.lines.length);
    const pct = percent(r.votes, total);
    ctx.fillStyle = "#f3efea";
    ctx.fillRect(pad, y, inner, h);
    ctx.fillStyle = "#fcdcc6";
    ctx.fillRect(pad, y, (inner * pct) / 100, h);
    ctx.fillStyle = "#161210";
    r.lines.forEach((line, i) => ctx.fillText(line, pad + 26, y + 30 + i * 42));
    ctx.textAlign = "right";
    ctx.fillText(`${pct}%`, W - pad - 26, y + 30);
    ctx.textAlign = "left";
    y += h + 20;
  }

  const date = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }).format(new Date());

  ctx.fillStyle = "#6f6a65";
  ctx.font = "26px Arial, sans-serif";
  ctx.fillText(
    `${total} ${total === 1 ? "vote" : "votes"} as of ${date} (Lagos)`,
    pad,
    y + 20,
  );
  ctx.fillText("Reader poll, not a scientific survey", pad, y + 60);

  const link = document.createElement("a");
  link.download = `infopype-poll-${poll.id}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export function Poll({
  story,
  className = "",
}: {
  story?: string;
  className?: string;
}) {
  const [poll, setPoll] = useState<Data | null>(null);
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const q = new URLSearchParams({
      visitor: visitorId(),
      index: String(index),
    });
    if (story) q.set("story", story);
    fetch(`/api/poll?${q}`)
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setPoll(d.poll ?? null);
        setCount(d.total ?? 1);
        setError("");
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [story, index]);
  // Keeps every copy of the same poll on the page in step
  useEffect(() => {
    const sync = (e: Event) => {
      const next = (e as CustomEvent<Data>).detail;
      setPoll((current) => (current?.id === next.id ? next : current));
    };
    window.addEventListener("poll-voted", sync);
    return () => window.removeEventListener("poll-voted", sync);
  }, []);
  if (!poll) return null;
  const done = Boolean(poll.voted) || poll.closed;
  const total = poll.options.reduce((n, o) => n + (o.votes ?? 0), 0);

  const vote = async (option: string) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/poll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: poll.id, option, visitor: visitorId() }),
      });
      const d = await res.json();
      if (!res.ok || !d.poll) throw new Error();
      setPoll(d.poll);
      window.dispatchEvent(new CustomEvent("poll-voted", { detail: d.poll }));
    } catch {
      setError("Your vote didn’t go through. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const pager = "hover:text-orange disabled:opacity-40";

  return (
    <section
      className={`rounded-md border border-line bg-white p-4 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-serif text-[18px] font-bold">{poll.question}</h2>
        {done && (
          <button
            type="button"
            onClick={() => downloadPng(poll, total)}
            aria-label="Download poll results as a picture"
            title="Download results (PNG)"
            className="grid size-8 shrink-0 place-items-center rounded-full border border-line hover:border-orange hover:text-orange"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3v12m0 0 5-5m-5 5-5-5M5 21h14" />
            </svg>
          </button>
        )}
      </div>

      <ul className="mt-3 space-y-2">
        {poll.options.map((o) => {
          const pct = percent(o.votes, total);
          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={done || busy}
                onClick={() => vote(o.id)}
                className={`relative flex w-full justify-between gap-3 overflow-hidden rounded-md border px-3 py-2 text-left text-[13px] font-semibold ${poll.voted === o.id ? "border-orange" : "border-line"} ${done ? "" : "hover:border-orange"}`}
              >
                {done && (
                  <span
                    aria-hidden
                    className="absolute inset-y-0 left-0 bg-orange-soft"
                    style={{ width: `${pct}%` }}
                  />
                )}
                <span className="relative">
                  {o.label}
                  {poll.voted === o.id && " ✓"}
                </span>
                {done && <span className="relative">{pct}%</span>}
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-[11px] text-muted">
        {done ? `${total} ${total === 1 ? "vote" : "votes"} · ` : ""}
        {poll.closed ? "Voting closed · " : ""}Reader poll, not a scientific
        survey
      </p>
      {error && (
        <p role="alert" className="mt-1 text-[12px] text-breaking">
          {error}
        </p>
      )}

      {count > 1 && (
        <div className="mt-3 flex items-center justify-between text-[12px] font-semibold">
          <button
            type="button"
            disabled={busy || index === 0}
            onClick={() => setIndex(index - 1)}
            className={pager}
          >
            ‹ Previous
          </button>
          <span className="text-muted">
            {index + 1} of {count}
          </span>
          <button
            type="button"
            disabled={busy || index >= count - 1}
            onClick={() => setIndex(index + 1)}
            className={pager}
          >
            Next ›
          </button>
        </div>
      )}
    </section>
  );
}
