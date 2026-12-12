import { useEffect, useRef, useState } from "react";
import { advanceWatch, parseWatchState, type WatchState } from "@/lib/video-watch";
import {
  loadYoutubeApi,
  YOUTUBE_ENDED,
  YOUTUBE_PLAYING,
  type YoutubePlayer,
} from "@/lib/youtube-iframe";

/**
 * - `loading`: the player is starting.
 * - `tracking`: watch time is counted while the video plays.
 * - `untracked`: the player is slow or cannot report back, so nothing is being counted.
 * - `no-player`: YouTube's script did not load; show a plain embed.
 * - `error`: YouTube refused to show this video here.
 */
export type WatchedVideoStatus = "loading" | "tracking" | "untracked" | "no-player" | "error";

const READY_TIMEOUT_MS = 10_000;

const storageKey = (lessonId: string) => `video-watch-${lessonId}`;

/** Plays a YouTube video inside `containerRef` and counts how much of it was really watched. */
export function useWatchedVideo(videoId: string | null, lessonId: string, title: string) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<WatchedVideoStatus>("loading");
  const [playing, setPlaying] = useState(false);
  const [watched, setWatched] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!videoId || !container) return;

    let active = true;
    let player: YoutubePlayer | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    let lastTick = 0;
    let state: WatchState = parseWatchState(localStorage.getItem(storageKey(lessonId)));

    setStatus("loading");
    setPlaying(false);
    setDuration(0);
    setWatched(state.watched);

    const read = (target: YoutubePlayer) => {
      const now = Date.now();
      state = advanceWatch(state, target.getCurrentTime(), (now - lastTick) / 1000);
      lastTick = now;
      setWatched(state.watched);
      setDuration(target.getDuration() || 0);
      localStorage.setItem(storageKey(lessonId), JSON.stringify(state));
    };
    const stop = (target: YoutubePlayer) => {
      if (!timer) return;
      clearInterval(timer);
      timer = undefined;
      read(target);
    };

    const readyTimeout = setTimeout(() => {
      if (active) setStatus((value) => (value === "loading" ? "untracked" : value));
    }, READY_TIMEOUT_MS);

    loadYoutubeApi()
      .then((api) => {
        if (!active) return;
        // YouTube replaces this element with its iframe, so React must not own it.
        const target = document.createElement("div");
        container.replaceChildren(target);
        player = new api.Player(target, {
          videoId,
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            start: Math.floor(state.position),
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (!active) return;
              event.target.getIframe().title = title;
              setDuration(event.target.getDuration() || 0);
              setStatus("tracking");
            },
            onStateChange: (event) => {
              if (!active) return;
              const isPlaying = event.data === YOUTUBE_PLAYING;
              setPlaying(isPlaying);
              if (!isPlaying) {
                stop(event.target);
                if (event.data === YOUTUBE_ENDED) {
                  // Next visit starts from the beginning, not from the last second.
                  state = { ...state, position: 0 };
                  localStorage.setItem(storageKey(lessonId), JSON.stringify(state));
                }
                return;
              }
              if (timer) return;
              // Resuming, possibly elsewhere in the video: start counting from here.
              state = { ...state, position: event.target.getCurrentTime() };
              lastTick = Date.now();
              timer = setInterval(() => read(event.target), 1000);
            },
            onError: () => {
              if (active) setStatus("error");
            },
          },
        });
      })
      .catch(() => {
        if (active) setStatus("no-player");
      });

    return () => {
      active = false;
      clearTimeout(readyTimeout);
      clearInterval(timer);
      player?.destroy();
      container.replaceChildren();
    };
  }, [videoId, lessonId, title]);

  return { containerRef, status, playing, watched, duration };
}
