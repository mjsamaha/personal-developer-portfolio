// Shared reader for the --effect-duration / --effect-ease tokens. Call client-side only, once motion is allowed.
const FALLBACK_SECONDS = 0.7;
const FALLBACK_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function readEffectTiming() {
  const styles = getComputedStyle(document.documentElement);
  const rawDuration = styles.getPropertyValue("--effect-duration").trim();
  const duration = rawDuration.endsWith("ms")
    ? parseFloat(rawDuration) / 1000
    : parseFloat(rawDuration);
  const bezier = /cubic-bezier\(([^)]+)\)/.exec(styles.getPropertyValue("--effect-ease"));
  const points = bezier ? bezier[1].split(",").map(Number) : [];
  return {
    duration: Number.isFinite(duration) && duration > 0 ? duration : FALLBACK_SECONDS,
    ease: (points.length === 4 && points.every(Number.isFinite) ? points : FALLBACK_EASE) as [
      number,
      number,
      number,
      number,
    ],
  };
}
