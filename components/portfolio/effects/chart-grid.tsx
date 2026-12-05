import { cn } from "cn";

// Original implementation (no third-party source): replaces the Aceternity grid, whose licence blocks copying.
export function ChartGrid({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0",
        "bg-[linear-gradient(to_right,var(--effect-line)_1px,transparent_1px),linear-gradient(to_bottom,var(--effect-line)_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] opacity-16 md:opacity-24 lg:bg-[size:3rem_3rem] lg:opacity-40",
        "mask-[radial-gradient(ellipse_at_72%_38%,currentColor_0%,transparent_72%)] lg:mask-[radial-gradient(ellipse_at_80%_50%,currentColor_0%,transparent_65%)]",
        className,
      )}
    />
  );
}
