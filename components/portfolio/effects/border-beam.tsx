"use client";

// Source: Magic UI Border Beam (registry item "border-beam", fetched 2026-12-04), MIT; adapted to loop while visible.
import { motion, type MotionStyle } from "motion/react";
import { cn } from "cn";
import { readEffectTiming } from "@/components/portfolio/effects/effect-timing";
import { useMotionAllowed } from "@/components/portfolio/effects/use-motion-allowed";

type BorderBeamProps = {
  size?: number;
  className?: string;
  borderWidth?: number;
};

export function BorderBeam({ size = 50, className, borderWidth = 1 }: BorderBeamProps) {
  const allowed = useMotionAllowed();

  if (!allowed) {
    return null;
  }

  const { duration, ease } = readEffectTiming();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] border-(length:--border-beam-width) border-transparent mask-[linear-gradient(transparent,transparent),linear-gradient(currentColor,currentColor)] mask-intersect [mask-clip:padding-box,border-box]"
      style={{ "--border-beam-width": `${borderWidth}px` } as React.CSSProperties}
    >
      <motion.div
        className={cn(
          "absolute aspect-square",
          "bg-linear-to-l from-(--color-from) via-(--color-to) to-transparent",
          className,
        )}
        style={
          {
            width: size,
            offsetPath: `rect(0 auto auto 0 round ${size}px)`,
            "--color-from": "var(--effect-beam)",
            "--color-to": "var(--effect-beam)",
          } as MotionStyle
        }
        initial={{ offsetDistance: "0%", opacity: 1 }}
        whileInView={{ offsetDistance: "100%", opacity: [1, 1, 0] }}
        viewport={{ once: false, amount: 0.6 }}
        transition={{
          duration: duration * 4,
          ease,
          repeat: Infinity,
          repeatDelay: duration * 1.2,
          opacity: { duration: duration * 4, times: [0, 0.85, 1] },
        }}
      />
    </div>
  );
}
