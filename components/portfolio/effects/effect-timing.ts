// Shared reader for the --effect-duration / --effect-ease tokens. Call client-side only, once motion is allowed.
const FALLBACK_SECONDS = 0.7;
const FALLBACK_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

// Evaluates a CSS cubic-bezier(x1, y1, x2, y2) easing, for engines that take an ease function.
export function bezierEase([x1, y1, x2, y2]: readonly [number, number, number, number]) {
  const axis = (a: number, b: number, t: number) =>
    3 * a * (1 - t) * (1 - t) * t + 3 * b * (1 - t) * t * t + t * t * t;
  return (progress: number) => {
    if (progress <= 0 || progress >= 1) {
      return progress;
    }
    let low = 0;
    let high = 1;
    let t = progress;
    for (let step = 0; step < 24; step += 1) {
      const x = axis(x1, x2, t);
      if (Math.abs(x - progress) < 1e-5) {
        break;
      }
      if (x < progress) {
        low = t;
      } else {
        high = t;
      }
      t = (low + high) / 2;
    }
    return axis(y1, y2, t);
  };
}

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
