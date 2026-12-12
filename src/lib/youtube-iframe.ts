/** Loads YouTube's player script and describes the small part of it the lesson page uses. */

export interface YoutubePlayer {
  getCurrentTime(): number;
  getDuration(): number;
  getIframe(): HTMLIFrameElement;
  destroy(): void;
}

interface YoutubePlayerOptions {
  videoId: string;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: (event: { target: YoutubePlayer }) => void;
    onStateChange?: (event: { target: YoutubePlayer; data: number }) => void;
    onError?: (event: { data: number }) => void;
  };
}

interface YoutubeApi {
  Player: new (element: HTMLElement, options: YoutubePlayerOptions) => YoutubePlayer;
}

declare global {
  interface Window {
    YT?: Partial<YoutubeApi>;
    onYouTubeIframeAPIReady?: () => void;
  }
}

/** Values of `event.data` in `onStateChange`. */
export const YOUTUBE_ENDED = 0;
export const YOUTUBE_PLAYING = 1;

let loading: Promise<YoutubeApi> | null = null;

export function loadYoutubeApi(): Promise<YoutubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT as YoutubeApi);
  loading ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YoutubeApi);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      // Let the next lesson try again.
      loading = null;
      script.remove();
      reject(new Error("YouTube player script did not load"));
    };
    document.head.append(script);
  });
  return loading;
}
