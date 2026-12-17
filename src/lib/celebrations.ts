/**
 * Which achievements and level a person has already been shown, so each one is celebrated once.
 * Kept per account in this browser: the first visit on a device marks everything as seen.
 */
import { ACHIEVEMENT_KEYS, type AchievementKey } from "./gamification";

export interface SeenState {
  keys: string[];
  level: number;
}

export type CelebrationEvent =
  | { kind: "achievement"; key: AchievementKey }
  | { kind: "level"; level: number };

export function diffCelebrations(
  seen: SeenState | null,
  current: { unlockedKeys: AchievementKey[]; level: number },
): { events: CelebrationEvent[]; next: SeenState } {
  const unlocked = ACHIEVEMENT_KEYS.filter((key) => current.unlockedKeys.includes(key));
  const next: SeenState = { keys: unlocked, level: current.level };
  if (!seen) return { events: [], next };

  const events: CelebrationEvent[] = unlocked
    .filter((key) => !seen.keys.includes(key))
    .map((key) => ({ kind: "achievement", key }));
  if (current.level > seen.level) events.push({ kind: "level", level: current.level });
  return { events, next };
}

const storageKey = (userId: string) => `sos-celebrations:${userId}`;

export function loadSeen(userId: string): SeenState | null {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (
      !value ||
      !Array.isArray(value.keys) ||
      !value.keys.every((k: unknown) => typeof k === "string") ||
      typeof value.level !== "number"
    ) {
      return null;
    }
    return { keys: value.keys, level: value.level };
  } catch {
    return null;
  }
}

export function saveSeen(userId: string, state: SeenState): void {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(state));
  } catch {
    // Private mode or full storage: the next visit simply starts silent again.
  }
}
