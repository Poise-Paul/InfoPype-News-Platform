"use client";

import { useEffect } from "react";

/** Counts one share per story per visit when a button inside a [data-share] wrapper is used. */
export function ShareTracker({ slug }: { slug: string }) {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!(e.target as Element).closest("[data-share] a, [data-share] button"))
        return;
      const key = `shared:${slug}`;
      try {
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");
      } catch {}
      fetch(`/api/share?slug=${encodeURIComponent(slug)}`, {
        method: "POST",
        keepalive: true,
      }).catch(() => {});
    };
    // Capture phase, so a share button that stops the click is still counted
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [slug]);

  return null;
}
