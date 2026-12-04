"use client";

// Source: Motion Primitives Animated Background (ibelick/motion-primitives@120f64f, MIT); adapted to be controlled by `currentId`.
import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { motion } from "motion/react";
import { cn } from "cn";
import { readEffectTiming } from "@/components/portfolio/effects/effect-timing";
import { useMotionAllowed } from "@/components/portfolio/effects/use-motion-allowed";

type AnimatedChild = ReactElement<{ "data-id": string; className?: string; children?: ReactNode }>;

type AnimatedBackgroundProps = {
  children: AnimatedChild[];
  // Id of the child that currently owns the indicator; null shows none.
  currentId: string | null;
  className?: string;
};

export function AnimatedBackground({ children, currentId, className }: AnimatedBackgroundProps) {
  const allowed = useMotionAllowed();

  if (!allowed) {
    return <>{children}</>;
  }

  const { duration, ease } = readEffectTiming();

  return (
    <>
      {Children.map(children, (child) => {
        if (!isValidElement(child)) {
          return child;
        }

        const active = child.props["data-id"] === currentId;
        return cloneElement(
          child,
          { className: cn("relative", child.props.className) },
          <>
            {active ? (
              <motion.span
                aria-hidden="true"
                layoutId="animated-background"
                className={cn("absolute inset-0 rounded-[inherit] bg-muted", className)}
                transition={{ duration, ease }}
              />
            ) : null}
            <span className="relative">{child.props.children}</span>
          </>,
        );
      })}
    </>
  );
}
