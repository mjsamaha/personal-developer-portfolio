"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

export function HeroUnderline() {
  const lineRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const line = lineRef.current;
    if (line === null) {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const context = gsap.context(() => {
      gsap.fromTo(
        line,
        { scaleX: 0, opacity: 0.6 },
        { scaleX: 1, opacity: 1, duration: 0.8, ease: "power2.out" },
      );
    }, line);

    return () => context.revert();
  }, []);

  return (
    <span
      ref={lineRef}
      aria-hidden="true"
      className="hero-rule block h-0.5 w-14 origin-left rounded-full bg-highlight"
    />
  );
}
