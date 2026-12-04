"use client";

import { useEffect, useRef } from "react";
import { useMotionAllowed } from "@/components/portfolio/effects/use-motion-allowed";

const FALLBACK_GULL_ID = "hero-gull-fallback";

function showFallbackGull() {
  const fallback = document.getElementById(FALLBACK_GULL_ID);
  if (fallback instanceof SVGElement) {
    fallback.style.removeProperty("opacity");
  }
}

function hideFallbackGull() {
  const fallback = document.getElementById(FALLBACK_GULL_ID);
  if (fallback instanceof SVGElement) {
    fallback.style.opacity = "0";
  }
}

// Original motif authored for this project (2026-12-04). One pass, decorative only.
export function FlightMotif() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const allowed = useMotionAllowed("(min-width: 64rem)");

  useEffect(() => {
    if (!allowed || containerRef.current === null) {
      showFallbackGull();
      return;
    }

    let active = true;
    let teardown: (() => void) | null = null;

    void Promise.all([
      import("lottie-web/build/player/lottie_light"),
      import("./flight-motif.json"),
    ])
      .then(([lottieModule, dataModule]) => {
        if (!active || containerRef.current === null) {
          return;
        }

        const lottie = lottieModule.default;
        const animationData = dataModule.default ?? dataModule;
        const animation = lottie.loadAnimation({
          container: containerRef.current,
          renderer: "svg",
          loop: true,
          autoplay: false,
          animationData,
          rendererSettings: {
            className: "hero-flight-motif",
            preserveAspectRatio: "xMidYMid meet",
          },
        });
        animation.setSpeed(0.8);

        const observer = new IntersectionObserver(
          ([entry]) => {
            if (entry.isIntersecting) {
              hideFallbackGull();
              animation.play();
              return;
            }
            animation.stop();
            showFallbackGull();
          },
          { threshold: 0.6 },
        );
        observer.observe(containerRef.current);

        const fail = () => showFallbackGull();
        animation.addEventListener("data_failed", fail);

        teardown = () => {
          observer.disconnect();
          animation.removeEventListener("data_failed", fail);
          animation.destroy();
          showFallbackGull();
        };
      })
      .catch(() => {
        showFallbackGull();
      });

    return () => {
      active = false;
      teardown?.();
      showFallbackGull();
    };
  }, [allowed]);

  if (!allowed) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 right-0 hidden size-[30rem] -translate-y-1/2 translate-x-[12%] lg:block"
    />
  );
}
