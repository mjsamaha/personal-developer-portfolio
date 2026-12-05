"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { bezierEase, readEffectTiming } from "@/components/portfolio/effects/effect-timing";
import { useMotionAllowed } from "@/components/portfolio/effects/use-motion-allowed";

export function ScrollEffects() {
  const allowEffects = useMotionAllowed();
  const allowWheelSmoothing = useMotionAllowed("(hover: hover) and (pointer: fine)");

  useEffect(() => {
    if (!allowEffects) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const accents = Array.from(document.querySelectorAll<HTMLElement>("[data-section-accent]"));
    if (accents.length === 0) {
      return;
    }

    const { duration, ease: bezier } = readEffectTiming();
    const ease = bezierEase(bezier);

    const context = gsap.context(() => {
      for (const accent of accents) {
        const section = accent.closest("section");
        if (!(section instanceof HTMLElement)) {
          continue;
        }

        gsap.fromTo(
          accent,
          {
            scaleX: 0.75,
            transformOrigin: "left center",
          },
          {
            scaleX: 1,
            ease,
            duration,
          },
        );

        const pulse = gsap.to(accent, {
          scaleX: 0.86,
          transformOrigin: "left center",
          duration: duration * 2.5,
          ease,
          repeat: -1,
          yoyo: true,
          paused: true,
        });

        ScrollTrigger.create({
          trigger: section,
          start: "top 88%",
          end: "bottom 12%",
          onEnter: () => pulse.play(),
          onEnterBack: () => pulse.play(),
          onLeave: () => pulse.pause(0),
          onLeaveBack: () => pulse.pause(0),
        });

        ScrollTrigger.create({
          trigger: section,
          start: "top 90%",
          once: true,
          onEnter: () =>
            gsap.to(accent, {
              scaleX: 1,
              duration,
              ease,
            }),
        });
      }
    });

    let lenis: Lenis | null = null;
    let ticker: ((time: number) => void) | null = null;

    if (allowWheelSmoothing) {
      lenis = new Lenis({
        autoRaf: false,
        anchors: false,
        smoothWheel: true,
        syncTouch: false,
        prevent: (node) =>
          node instanceof HTMLElement && node.closest("[data-lenis-prevent]") !== null,
      });

      lenis.on("scroll", ScrollTrigger.update);

      ticker = (time) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(ticker);
      gsap.ticker.lagSmoothing(0);
    }

    return () => {
      if (ticker !== null) {
        gsap.ticker.remove(ticker);
      }
      lenis?.destroy();
      context.revert();
      for (const accent of accents) {
        accent.style.removeProperty("transform");
        accent.style.removeProperty("transform-origin");
      }
    };
  }, [allowEffects, allowWheelSmoothing]);

  return null;
}
