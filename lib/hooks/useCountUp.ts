"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/theme/motion";

/**
 * Animates a number from 0 (or the previous target) to `target` with an
 * ease-out curve. Returns the current value and whether it is still running.
 * Under prefers-reduced-motion it returns the target at once.
 */
export function useCountUp(target: number, duration = 600): { value: number; running: boolean } {
  const reduced = usePrefersReducedMotion();
  // Starts at 0 and running, so the first frame never flashes the final value.
  const [state, setState] = useState({ value: 0, running: true });
  const from = useRef(0);

  useEffect(() => {
    if (reduced || !Number.isFinite(target)) {
      from.current = target;
      return;
    }
    const start = from.current;
    let frame = 0;
    let t0: number | null = null;
    const step = (now: number) => {
      t0 ??= now;
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setState({ value: start + (target - start) * eased, running: p < 1 });
      if (p < 1) frame = requestAnimationFrame(step);
      else from.current = target;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduced]);

  return reduced ? { value: target, running: false } : state;
}
