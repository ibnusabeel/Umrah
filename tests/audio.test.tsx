/**
 * T-021 Audio subsystem (SPEC US-2 AC 7–8, US-4 AC 7 + edge cases; DESIGN C-9).
 * Proves the structural claims: one <audio> element, exclusive playback, label swap, and the
 * unavailable/error text note. Audio FILES are B-006; these tests use stubbed media events.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AudioProvider, useAudio } from "@/components/audio/AudioProvider";
import { AudioButton } from "@/components/content/AudioButton";
import { I18nProvider } from "@/components/system/I18nProvider";

let playMock: ReturnType<typeof vi.fn>;
let pauseMock: ReturnType<typeof vi.fn>;
let loadMock: ReturnType<typeof vi.fn>;

function Clip({ id }: { id: string }) {
  const audio = useAudio();
  const src = `/audio/${id}.mp3`;
  return (
    <div>
      <AudioButton src={src} state={audio.statusFor(id)} onPlay={() => audio.play(id, src)} onPause={audio.pause} />
      <span data-testid={`state-${id}`}>{audio.statusFor(id)}</span>
    </div>
  );
}

function Harness() {
  const audio = useAudio();
  return (
    <>
      <Clip id="dua-a" />
      <Clip id="dua-b" />
      <button type="button" onClick={audio.stop}>
        stop
      </button>
    </>
  );
}

const renderHarness = () =>
  render(
    <I18nProvider lang="th" dir="ltr">
      <AudioProvider>
        <Harness />
      </AudioProvider>
    </I18nProvider>,
  );

const audioElement = () => document.querySelector("audio") as HTMLAudioElement;

beforeEach(() => {
  playMock = vi.fn(() => Promise.resolve());
  pauseMock = vi.fn();
  loadMock = vi.fn();
  Object.defineProperty(HTMLMediaElement.prototype, "play", { configurable: true, value: playMock });
  Object.defineProperty(HTMLMediaElement.prototype, "pause", { configurable: true, value: pauseMock });
  Object.defineProperty(HTMLMediaElement.prototype, "load", { configurable: true, value: loadMock });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("AudioProvider (T-021)", () => {
  it("renders exactly one <audio> element for the whole app", () => {
    renderHarness();
    expect(document.querySelectorAll("audio")).toHaveLength(1);
  });

  it("starting B stops A (exclusive playback by construction)", () => {
    renderHarness();
    fireEvent.click(screen.getAllByTestId("audio-button")[0]);
    fireEvent(audioElement(), new Event("playing"));
    expect(screen.getByTestId("state-dua-a")).toHaveTextContent("playing");

    fireEvent.click(screen.getAllByTestId("audio-button")[1]);
    expect(screen.getByTestId("state-dua-a")).toHaveTextContent("idle");
    expect(screen.getByTestId("state-dua-b")).toHaveTextContent("loading");

    fireEvent(audioElement(), new Event("playing"));
    expect(screen.getByTestId("state-dua-b")).toHaveTextContent("playing");
    expect(screen.getByTestId("state-dua-a")).toHaveTextContent("idle");
  });

  it("pause returns the active clip to idle without dropping the source", () => {
    renderHarness();
    fireEvent.click(screen.getAllByTestId("audio-button")[0]);
    fireEvent(audioElement(), new Event("playing"));
    fireEvent.click(screen.getByRole("button", { name: "หยุดเสียง" }));
    expect(screen.getByTestId("state-dua-a")).toHaveTextContent("idle");
    expect(pauseMock).toHaveBeenCalled();
  });

  it("stop clears the source (step change / unmount contract)", () => {
    renderHarness();
    fireEvent.click(screen.getAllByTestId("audio-button")[0]);
    expect(audioElement().getAttribute("src")).toBe("/audio/dua-a.mp3");
    fireEvent.click(screen.getByRole("button", { name: "stop" }));
    expect(audioElement().getAttribute("src")).toBeNull();
    expect(screen.getByTestId("state-dua-a")).toHaveTextContent("idle");
  });

  it("a rejected play() becomes the unavailable state, never a raw error", async () => {
    playMock.mockImplementationOnce(() => Promise.reject(new Error("autoplay blocked")));
    renderHarness();
    fireEvent.click(screen.getAllByTestId("audio-button")[0]);
    await waitFor(() => expect(screen.getByTestId("state-dua-a")).toHaveTextContent("error"));
    // The error state renders the deck's text note instead of a dead button.
    expect(screen.getAllByTestId("audio-unavailable").length).toBeGreaterThan(0);
  });

  it("a clip that never starts within 1 s becomes unavailable (≤1 s spinner)", () => {
    vi.useFakeTimers();
    renderHarness();
    fireEvent.click(screen.getAllByTestId("audio-button")[0]);
    expect(screen.getByTestId("state-dua-a")).toHaveTextContent("loading");
    act(() => {
      vi.advanceTimersByTime(1001);
    });
    expect(screen.getByTestId("state-dua-a")).toHaveTextContent("error");
  });
});

describe("C-9 AudioButton", () => {
  const renderButton = (state: "idle" | "playing" | "loading" | "unavailable", src: string | null = "/audio/x.mp3") =>
    render(
      <I18nProvider lang="th" dir="ltr">
        <AudioButton src={src} state={state} onPlay={() => {}} onPause={() => {}} />
      </I18nProvider>,
    );

  it("swaps the accessible name play ⇄ pause", () => {
    const { rerender } = renderButton("idle");
    expect(screen.getByRole("button", { name: "ฟังเสียง" })).toBeInTheDocument();
    rerender(
      <I18nProvider lang="th" dir="ltr">
        <AudioButton src="/audio/x.mp3" state="playing" onPlay={() => {}} onPause={() => {}} />
      </I18nProvider>,
    );
    expect(screen.getByRole("button", { name: "หยุดเสียง" })).toBeInTheDocument();
  });

  it("renders a text note, not a button, when unavailable", () => {
    renderButton("unavailable", null);
    expect(screen.queryByTestId("audio-button")).toBeNull();
    expect(screen.getByTestId("audio-unavailable")).toHaveTextContent("เสียงยังใช้ไม่ได้ตอนนี้");
  });

  it("shows the loading spinner with an aria-busy button", () => {
    renderButton("loading");
    const button = screen.getByRole("button", { name: "กำลังโหลดเสียง…" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toBeDisabled();
  });
});

describe("CREDITS — D-010 not-sourced section", () => {
  const credits = readFileSync(resolve(process.cwd(), "public/audio/CREDITS.md"), "utf8");
  const section = credits.split("## Not sourced")[1]?.split("## Licensing note")[0] ?? "";

  it("has one not-sourced row per du'a record and ships no clip row", () => {
    // The 10 records the D-010 census covered are named explicitly, so a lost row is a hard fail.
    const censused = [
      "dua-talbiyah",
      "dua-black-stone",
      "dua-between-corners",
      "dua-maqam",
      "dua-safa",
      "dua-sai",
      "dua-zamzam",
      "dua-enter-masjid",
      "dua-travel",
      "dua-after-umrah",
    ];
    const records = (JSON.parse(readFileSync(resolve(process.cwd(), "data", "duas.json"), "utf8")) as {
      items: { id: string }[];
    }).items;
    const rows = section.split("\n").filter((line) => line.startsWith("| `dua-"));
    // T-037 expanded the library past the census: every shipped record still needs a row, so the
    // count follows the data instead of a hardcoded 10.
    expect(rows).toHaveLength(records.length);
    for (const id of censused) expect(credits).toContain(`\`${id}\``);
    for (const record of records) expect(credits).toContain(`\`${record.id}\``);
    expect(credits).not.toMatch(/\.mp3/);
    expect(credits).toContain("No recorded recitation ships in v1");
  });
});
