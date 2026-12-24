"use client";

import { useEffect, useRef } from "react";
import { calm } from "@/lib/gl";

/** Dances in a loop; stands still for readers who asked for less motion. */
export function FoxVideo() {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (calm()) video.current?.pause();
    else video.current?.play().catch(() => {});
  }, []);
  return (
    <video ref={video} loop muted playsInline preload="auto" aria-hidden>
      <source src="/videos/Fox2🦊.webm" type="video/webm" />
    </video>
  );
}
