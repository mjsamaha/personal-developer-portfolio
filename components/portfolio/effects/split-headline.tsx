"use client";

// Source: React Bits SplitText (TS + Tailwind variant, reactbits.dev/r/SplitText-TS-TW, fetched 2026-12-04); adapted to preserve one accessible server headline.
import { useEffect } from "react";
import { gsap } from "gsap";
import { readEffectTiming } from "@/components/portfolio/effects/effect-timing";
import { useMotionAllowed } from "@/components/portfolio/effects/use-motion-allowed";

type SplitHeadlineProps = {
  targetId: string;
};

function restoreHeadline(node: HTMLElement, text: string) {
  node.textContent = text;
}

export function SplitHeadline({ targetId }: SplitHeadlineProps) {
  const allowed = useMotionAllowed();

  useEffect(() => {
    if (!allowed) {
      return;
    }

    const node = document.getElementById(targetId);
    if (!(node instanceof HTMLElement)) {
      return;
    }

    const original = node.textContent?.trim() ?? "";
    const words = original.split(/\s+/).filter(Boolean);
    if (words.length < 2) {
      return;
    }

    const { duration } = readEffectTiming();
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < words.length; index += 1) {
      const span = document.createElement("span");
      span.dataset.splitWord = "true";
      span.textContent = words[index];
      span.style.display = "inline-block";
      span.style.willChange = "transform,color";
      fragment.appendChild(span);
      if (index < words.length - 1) {
        fragment.appendChild(document.createTextNode(" "));
      }
    }

    node.textContent = "";
    node.appendChild(fragment);
    const spans = Array.from(node.querySelectorAll<HTMLElement>("[data-split-word]"));
    if (spans.length === 0) {
      restoreHeadline(node, original);
      return;
    }

    const tween = gsap.fromTo(
      spans,
      {
        y: "0.22em",
        color: "var(--foreground)",
      },
      {
        y: "0em",
        color: "var(--highlight)",
        duration: Math.min(duration * 1.35, 0.9),
        ease: "power2.out",
        stagger: 0.05,
        yoyo: true,
        repeat: -1,
        paused: true,
      },
    );

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          tween.play();
          return;
        }
        tween.pause(0);
        gsap.set(spans, { y: "0em", color: "var(--foreground)" });
      },
      { threshold: 0.6 },
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      tween.kill();
      restoreHeadline(node, original);
    };
  }, [allowed, targetId]);

  return null;
}
