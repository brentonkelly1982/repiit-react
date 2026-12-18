import {
  test,
  expect,
  click,
  home,
  button,
  answer,
  importRoutines,
  routine,
  type Page,
} from "./fixtures";

async function freeze(p: Page) {
  await p.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
  await p.clock.pauseAt(new Date("2026-01-01T12:01:00Z"));
}

test("automatic finish, pause accounting, newest first, clear history and reload", async ({
  page: p,
}) => {
  await freeze(p);
  await home(p);
  await importRoutines(p, routine("Timed"), routine("Manual", false));
  await click(p, "Play Timed");
  await expect(button(p, "Back")).toBeDisabled();
  await expect(p.locator("progress")).toHaveAttribute("value", "1");
  await expect(p.locator(".item")).toHaveText("Finish");
  await p.clock.fastForward(4000);
  await expect(p.locator(".ring strong")).toHaveText("00:08");
  await click(p, "Pause");
  await p.clock.fastForward(60000);
  await click(p, "Play");
  await p.clock.fastForward(10000);
  await expect(p.locator(".center p")).toContainText("00:12");
  await click(p, "Close");
  await click(p, "Play Manual");
  await p.clock.fastForward(65000);
  await expect(p.locator(".ring")).toContainText("8 reps");
  await click(p, "Done");
  await expect(p.locator(".center p")).toContainText("01:05");
  await click(p, "Done");
  await click(p, "History");
  await expect(p.locator(".card")).toHaveCount(2);
  await p.reload();
  await click(p, "History");
  await expect(p.locator(".card").first()).toContainText("Manual");
  await expect(p.locator(".card").first()).toContainText("01:05");
  await expect(p.locator(".card").last()).toContainText("00:12");
  answer(p, false);
  await click(p, "Clear history");
  await expect(p.locator(".card")).toHaveCount(2);
  answer(p);
  await click(p, "Clear history");
  await expect(p.locator(".card")).toHaveCount(0);
  await p.reload();
  await click(p, "History");
  await expect(
    p.getByText("Completed workouts will appear here."),
  ).toBeVisible();
});

test("catch up across intervals, stop for reps, resume and omit final rest", async ({
  page: p,
}) => {
  await freeze(p);
  await home(p);
  const w = routine("Combo");
  w.leadInTime = "0:03";
  const r = w.rounds[0];
  r.sets = "2";
  r.exercises[0].restDuration = "0:05";
  r.exercises.push(...routine("Reps", false).rounds[0].exercises);
  await importRoutines(p, w);
  await click(p, "Play Combo");
  await expect(p.locator("progress")).toHaveAttribute("max", "4");
  await p.clock.fastForward(16000);
  await expect(p.locator(".ring strong")).toHaveText("00:04");
  await expect(p.locator(".item")).toContainText("8 reps");
  await p.clock.fastForward(17000);
  await expect(p.locator(".ring strong")).toHaveText("8 reps");
  await click(p, "Done");
  await expect(p.locator(".ring strong")).toHaveText("00:12");
  await expect(p.getByText(/Set 2 of 2/)).toBeVisible();
  await click(p, "Pause");
  await click(p, "Back");
  await expect(button(p, "Play")).toBeVisible();
  await click(p, "Done");
  await click(p, "Play");
  await p.clock.fastForward(17000);
  await expect(p.locator(".item")).toHaveText("Finish");
  await click(p, "Done");
  await expect(p.locator(".center p")).toHaveText("00:50 · 4 exercises");
});

test("voice selection, preview, countdown, session mute, finish and persistent guidance preference", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const speech = Object.assign(new EventTarget(), {
      getVoices: () => [{ name: "Coach", lang: "en-US", voiceURI: "coach" }],
      cancel: () => {},
      speak: (m: SpeechSynthesisUtterance) => {
        document.body.dataset.cue = m.voice?.voiceURI + " " + m.text;
      },
    });
    Object.defineProperty(window, "speechSynthesis", { value: speech });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(public text: string) {}
      },
    });
  });
  await freeze(p);
  await home(p);
  await importRoutines(p, routine("Countdown"));
  await click(p, "Settings");
  await p.getByRole("combobox").selectOption("coach");
  await expect(p.getByRole("combobox")).toHaveValue("coach");
  await click(p, "Test voice");
  const body = p.locator("body");
  await expect(body).toHaveAttribute("data-cue", /^coach Get ready/);
  await click(p, "Close");
  await p.reload();
  await click(p, "Play Countdown");
  await expect(body).toHaveAttribute("data-cue", "coach Squat, 12 seconds");
  await p.clock.fastForward(7000);
  await expect(body).toHaveAttribute("data-cue", "coach 5");
  await click(p, "Toggle voice");
  await p.clock.fastForward(2000);
  await expect(body).toHaveAttribute("data-cue", "coach 5");
  await click(p, "Toggle voice");
  await p.clock.fastForward(2000);
  await expect(body).toHaveAttribute("data-cue", "coach 1");
  await p.clock.fastForward(1000);
  await expect(body).toHaveAttribute("data-cue", /Workout complete/);
  await click(p, "Done");
  await click(p, "Settings");
  await p.getByLabel("Voice guidance").click();
  await expect(p.getByLabel("Voice guidance")).not.toBeChecked();
  await click(p, "Close");
  await p.reload();
  await click(p, "Settings");
  await expect(p.getByLabel("Voice guidance")).not.toBeChecked();
  await click(p, "Close");
  await click(p, "Play Full Body Blast");
  await expect(body).not.toHaveAttribute("data-cue", /.+/);
});

test("unavailable speech, denied wake lock and early exit do not record a completion", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", { value: undefined });
    Object.defineProperty(navigator, "wakeLock", {
      value: {
        request: async () => {
          document.body.dataset.denied = "yes";
          throw new DOMException("Denied", "NotAllowedError");
        },
      },
    });
  });
  await home(p);
  await click(p, "Settings");
  await expect(button(p, "Test voice")).toBeDisabled();
  await click(p, "Close");
  await click(p, "Play Cardio Crush");
  await expect(p.locator("body")).toHaveAttribute("data-denied", "yes");
  await click(p, "Skip");
  answer(p, false);
  await p.keyboard.press("Escape");
  await expect(p.locator(".ring")).toContainText("Jumping Jack");
  answer(p);
  await click(p, "Close");
  await click(p, "History");
  await expect(p.locator(".card")).toHaveCount(0);
});

test("wake locks are released on pause, including a late grant, and on exit", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    let released = 0;
    Object.defineProperty(navigator, "wakeLock", {
      value: {
        request: () =>
          new Promise((resolve) => {
            window.addEventListener(
              "grant",
              () =>
                resolve({
                  release: () => {
                    document.body.dataset.released = String(++released);
                  },
                }),
              { once: true },
            );
          }),
      },
    });
  });
  await home(p);
  await click(p, "Play Cardio Crush");
  await click(p, "Pause");
  await p.evaluate(() => window.dispatchEvent(new Event("grant")));
  await expect(p.locator("body")).toHaveAttribute("data-released", "1");
  await click(p, "Play");
  await p.evaluate(() => window.dispatchEvent(new Event("grant")));
  answer(p);
  await click(p, "Close");
  await expect(p.locator("body")).toHaveAttribute("data-released", "2");
});

test("Settings survives a failed first voice lookup and recovers without a reload", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    let first = true;
    Object.defineProperty(window, "speechSynthesis", {
      value: Object.assign(new EventTarget(), {
        getVoices() {
          if (first) {
            first = false;
            throw new DOMException("Unavailable", "NotAllowedError");
          }
          return [{ name: "Coach", lang: "en-US", voiceURI: "coach" }];
        },
      }),
    });
  });
  await home(p);
  await click(p, "Settings");
  await expect(p.locator("select option")).toHaveText(["System default"]);
  await click(p, "Export");
  await expect(p.getByLabel("Workout backup")).not.toHaveValue("");
  await p.evaluate(() =>
    speechSynthesis.dispatchEvent(new Event("voiceschanged")),
  );
  await expect(p.locator("select option")).toHaveText([
    "System default",
    "Coach (en-US)",
  ]);
  await click(p, "Close");
  await expect(p.locator("article")).toHaveCount(5);
});

test("Settings opens and closes with a partial speech API", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      value: { getVoices: () => [] },
    });
  });
  await home(p);
  await click(p, "Settings");
  await expect(button(p, "Test voice")).toBeDisabled();
  await click(p, "Close");
  await click(p, "Settings");
  await expect(p.getByLabel("Workout backup")).toBeVisible();
});
