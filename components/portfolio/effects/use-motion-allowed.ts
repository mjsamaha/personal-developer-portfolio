"use client";

import { useMemo, useSyncExternalStore } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
type MediaQueryListLegacy = MediaQueryList & {
  addListener?: (listener: (event: MediaQueryListEvent) => void) => void;
  removeListener?: (listener: (event: MediaQueryListEvent) => void) => void;
};

function bindChange(mediaQuery: MediaQueryList, onChange: () => void) {
  if ("addEventListener" in mediaQuery) {
    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
  }

  const legacyQuery = mediaQuery as MediaQueryListLegacy;
  const listener = () => onChange();
  legacyQuery.addListener?.(listener);
  return () => legacyQuery.removeListener?.(listener);
}

export function useMotionAllowed(extraQuery?: string) {
  const optionalQuery = useMemo(() => extraQuery?.trim() || null, [extraQuery]);

  return useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === "undefined") {
        return () => undefined;
      }

      const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
      const optional = optionalQuery ? window.matchMedia(optionalQuery) : null;
      const unbindReduced = bindChange(reducedMotion, onStoreChange);
      const unbindOptional = optional ? bindChange(optional, onStoreChange) : null;

      return () => {
        unbindReduced();
        unbindOptional?.();
      };
    },
    () => {
      if (typeof window === "undefined") {
        return false;
      }

      const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
      if (reducedMotion.matches) {
        return false;
      }

      if (!optionalQuery) {
        return true;
      }

      return window.matchMedia(optionalQuery).matches;
    },
    () => false,
  );
}
