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

export function Poll({
  story,
  className = "",
}: {
  story?: string;
  className?: string;
}) {
  const [poll, setPoll] = useState<Data | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const q = new URLSearchParams({ visitor: visitorId() });
    if (story) q.set("story", story);
    fetch(`/api/poll?${q}`)
      .then((r) => r.json())
      .then((d) => setPoll(d.poll ?? null))
      .catch(() => {});
  }, [story]);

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
    } catch {
      setError("Your vote didn’t go through. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className={`rounded-md border border-line bg-white p-4 ${className}`}
    >
      <h2 className="font-serif text-[18px] font-bold">{poll.question}</h2>
      <ul className="mt-3 space-y-2">
        {poll.options.map((o) => {
          const pct = total ? Math.round(((o.votes ?? 0) / total) * 100) : 0;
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
    </section>
  );
}
