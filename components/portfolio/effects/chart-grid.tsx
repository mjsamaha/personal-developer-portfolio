import { cn } from "cn";

// Original implementation (no third-party source): replaces the Aceternity grid, whose licence blocks copying.
export function ChartGrid({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 hidden lg:block",
        "bg-[linear-gradient(to_right,var(--effect-line)_1px,transparent_1px),linear-gradient(to_bottom,var(--effect-line)_1px,transparent_1px)] bg-[size:3rem_3rem] opacity-40",
        "mask-[radial-gradient(ellipse_at_80%_50%,#000_0%,transparent_65%)]",
        className,
      )}
    />
  );
}
