import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useGamification } from "@/hooks/use-gamification";
import { diffCelebrations, loadSeen, saveSeen, type CelebrationEvent } from "@/lib/celebrations";
import { CelebrationQueue } from "./CelebrationQueue";

const noop = () => {};

/**
 * Watches the signed-in person's achievements and level and queues a card for each new one.
 * Mounted once at the root, so navigating away (as finishing a lesson does) never drops a card.
 */
export function CelebrationHost() {
  const { user } = useAuth();
  return user ? <SignedInCelebrations userId={user.id} /> : null;
}

function SignedInCelebrations({ userId }: { userId: string }) {
  const { ready, achievements, level } = useGamification();
  const [events, setEvents] = useState<CelebrationEvent[]>([]);
  const unlocked = achievements.filter((a) => a.unlocked).map((a) => a.key);
  const unlockedKey = unlocked.join(",");

  useEffect(() => {
    // Before everything has loaded the numbers would only be partial: wait, or the first
    // visit would record an empty state and then celebrate everything at once.
    if (!ready) return;
    const { events: fresh, next } = diffCelebrations(loadSeen(userId), {
      unlockedKeys: unlocked,
      level: level.level,
    });
    saveSeen(userId, next);
    if (fresh.length > 0) setEvents((queued) => [...queued, ...fresh]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, ready, unlockedKey, level.level]);

  return <CelebrationQueue events={events} achievements={achievements} onDone={noop} />;
}
