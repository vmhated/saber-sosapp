import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VideoStep } from "./VideoStep";

const video = {
  containerRef: { current: null },
  status: "tracking",
  playing: false,
  watched: 0,
  duration: 600,
};
vi.mock("@/hooks/use-watched-video", () => ({ useWatchedVideo: () => video }));

const lesson = {
  id: "l1",
  title: "Uso do DEA",
  video_url: "https://www.youtube.com/watch?v=kME0jtmkIdw",
  video_duration_seconds: 0,
} as any;

const setup = (props: Partial<Parameters<typeof VideoStep>[0]> = {}) => {
  const onComplete = vi.fn().mockResolvedValue({ completed: true, remainingSeconds: 0 });
  const onNext = vi.fn();
  render(
    <VideoStep
      lesson={lesson}
      isCompleted={false}
      serverTracked
      onComplete={onComplete}
      onNext={onNext}
      {...props}
    />,
  );
  return { onComplete: (props.onComplete as typeof onComplete) ?? onComplete, onNext };
};
const nextButton = () =>
  screen.getByRole("button", { name: /Ir para a atividade/ }) as HTMLButtonElement;
const flush = () => act(async () => {});

describe("VideoStep", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(video, { status: "tracking", playing: false, watched: 0, duration: 600 });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("tells how much is left and keeps the activity closed", async () => {
    video.watched = 10;
    const { onComplete } = setup();
    await flush();
    expect(screen.getByText(/Faltam 20 s/)).toBeTruthy();
    expect(nextButton().disabled).toBe(true);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("confirms by itself once enough was watched", async () => {
    video.watched = 30;
    const { onComplete, onNext } = setup();
    await flush();
    expect(onComplete).toHaveBeenCalledTimes(1);
    fireEvent.click(nextButton());
    expect(onNext).toHaveBeenCalled();
  });

  it("waits out the time the server still asks for, then confirms again", async () => {
    video.watched = 30;
    const onComplete = vi
      .fn()
      .mockResolvedValueOnce({ completed: false, remainingSeconds: 3 })
      .mockResolvedValue({ completed: true, remainingSeconds: 0 });
    setup({ onComplete });
    await flush();
    expect(nextButton().disabled).toBe(true);
    for (let i = 0; i < 4; i++) await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(onComplete).toHaveBeenCalledTimes(2);
    expect(nextButton().disabled).toBe(false);
  });

  it("offers a retry when saving fails, without repeating by itself", async () => {
    video.watched = 30;
    const onComplete = vi.fn().mockResolvedValue({ completed: false, remainingSeconds: null });
    setup({ onComplete });
    await flush();
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    expect(onComplete).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await flush();
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it.each(["untracked", "no-player", "error"])(
    "lets the student confirm by hand when the player is %s",
    async (status) => {
      video.status = status;
      const { onComplete } = setup();
      await flush();
      expect(onComplete).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Já assisti ao vídeo" }));
      await flush();
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(nextButton().disabled).toBe(false);
    },
  );

  it("does not block a lesson without video", async () => {
    const { onComplete } = setup({ lesson: { ...lesson, video_url: null } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar sem vídeo" }));
    await flush();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("opens the activity for visitors without calling the server", async () => {
    video.watched = 30;
    const { onComplete } = setup({ serverTracked: false });
    await flush();
    expect(onComplete).not.toHaveBeenCalled();
    expect(nextButton().disabled).toBe(false);
  });
});
