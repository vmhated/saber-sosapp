/** Adult chest compression rate, the same range taught in the lessons. */
export const TARGET_RATE = { min: 100, max: 120 };
/** Ends of the on-screen scale; the target range sits exactly in the middle. */
export const RATE_SCALE = { min: 60, max: 160 };

const RESET_AFTER_MS = 2000;
const IGNORE_WITHIN_MS = 150;
const BEATS_KEPT = 9;

export type RateStatus = "slow" | "good" | "fast";

/** Adds a tap. A long pause starts over, and an accidental double fire is dropped. */
export function addBeat(beats: number[], now: number): number[] {
  const last = beats[beats.length - 1];
  if (last === undefined || now - last > RESET_AFTER_MS) return [now];
  if (now - last < IGNORE_WITHIN_MS) return beats;
  return [...beats, now].slice(-BEATS_KEPT);
}

/** Average rate over the kept taps, or null until there are enough to mean something. */
export function beatsPerMinute(beats: number[]): number | null {
  if (beats.length < 4) return null;
  const span = beats[beats.length - 1] - beats[0];
  return Math.round(((beats.length - 1) / span) * 60_000);
}

export function rateStatus(bpm: number): RateStatus {
  if (bpm < TARGET_RATE.min) return "slow";
  return bpm > TARGET_RATE.max ? "fast" : "good";
}

/** Where a rate falls on the scale, from 0 to 1. */
export function scalePosition(bpm: number): number {
  const ratio = (bpm - RATE_SCALE.min) / (RATE_SCALE.max - RATE_SCALE.min);
  return Math.min(1, Math.max(0, ratio));
}
