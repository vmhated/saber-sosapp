import { useEffect, useState } from "react";
import { useCalmMotion } from "@/hooks/use-calm-motion";

/** Counts from 0 to `target` with an ease-out; with reduced motion it shows `target` at once. */
export function useCountUp(target: number, durationMs: number): number {
  const calm = useCalmMotion();
  const [value, setValue] = useState(calm ? target : 0);

  useEffect(() => {
    if (calm) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / durationMs);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs, calm]);

  return value;
}
