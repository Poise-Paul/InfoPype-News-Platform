"use client";

import { useState } from "react";

import { Play } from "./icons";

/**
 * A video in a story. The video only loads when the reader taps play; until then just a cover shows.
 * (A clip with no cover picture shows its own first frame, which loads only the start of the file.)
 * YouTube plays in its privacy-friendly player, uploaded clips in the browser's own.
 */
export function StoryVideo({
  youTube,
  src,
  type = "video/mp4",
  poster,
  title,
  upright = false,
  boxed = false,
  className = "",
}: {
  /** A YouTube video ID… */
  youTube?: string;
  /** …or the address of an uploaded clip. */
  src?: string;
  type?: string;
  /** Cover picture. YouTube videos use their own when there is none. */
  poster?: string | null;
  title: string;
  /** Upright video (YouTube Shorts). */
  upright?: boolean;
  /** Keep the 16:9 box while playing, whatever the video's shape (homepage). */
  boxed?: boolean;
  className?: string;
}) {
  const [playing, setPlaying] = useState(false);
  // Uploaded clips take their own shape once playing, so upright phone videos aren't squeezed.
  const shape =
    upright && !boxed
      ? "aspect-[9/16] max-w-[360px] mx-auto"
      : playing && src && !boxed
        ? ""
        : "aspect-video";
  const cover =
    poster ||
    (youTube ? `https://i.ytimg.com/vi/${youTube}/hqdefault.jpg` : null);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl bg-ink ${shape} ${className}`}
    >
      {!playing ? (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play video: ${title}`}
          className="group absolute inset-0 grid size-full cursor-pointer place-items-center"
        >
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt=""
              loading={poster ? undefined : "lazy"}
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <video
              src={`${src}#t=0.1`}
              preload="metadata"
              muted
              playsInline
              tabIndex={-1}
              aria-hidden
              className="absolute inset-0 size-full object-contain"
            />
          )}
          <span className="absolute inset-0 bg-black/20 transition group-hover:bg-black/30" />
          <span className="relative grid size-16 place-items-center rounded-full bg-orange text-white shadow-lg transition group-hover:scale-105 sm:size-[72px]">
            <Play size={28} className="translate-x-[2px]" />
          </span>
        </button>
      ) : youTube ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youTube}?autoplay=1&playsinline=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <video
          controls
          autoPlay
          playsInline
          poster={cover ?? undefined}
          className={
            boxed
              ? "absolute inset-0 size-full object-contain"
              : "mx-auto block max-h-[80vh] w-full"
          }
        >
          <source src={src} type={type} />
          Your browser can&apos;t play this video.
        </video>
      )}
    </div>
  );
}
