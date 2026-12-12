import { videoRequiredSeconds } from "./lesson-steps";

export interface WatchState {
  /** Where the video is, in seconds. */
  position: number;
  /** Seconds that actually played. Skipped parts are not included. */
  watched: number;
}

/**
 * Moves the state to the player's new position. `elapsed` is the real time since the last reading:
 * up to double speed counts as watching, a bigger jump is a skip.
 */
export function advanceWatch(state: WatchState, position: number, elapsed: number): WatchState {
  const played = position - state.position;
  const counts = played > 0 && played <= elapsed * 2 + 1;
  return { position, watched: state.watched + (counts ? played : 0) };
}

/**
 * Seconds to watch before the video step can be completed: the server's rule, capped at 80% of the
 * real video so a wrong registered duration never asks for more than the video has.
 */
export function requiredWatchSeconds(
  registeredDuration: number | null | undefined,
  realDuration: number,
): number {
  const required = videoRequiredSeconds(registeredDuration);
  return realDuration > 0 ? Math.min(required, Math.floor(realDuration * 0.8)) : required;
}

const toSeconds = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;

export function parseWatchState(saved: string | null): WatchState {
  try {
    const value = JSON.parse(saved ?? "null");
    return { position: toSeconds(value?.position), watched: toSeconds(value?.watched) };
  } catch {
    return { position: 0, watched: 0 };
  }
}

/** "45 s" or "2 min 05 s". */
export function formatRemaining(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return minutes > 0 ? `${minutes} min ${rest.toString().padStart(2, "0")} s` : `${rest} s`;
}
