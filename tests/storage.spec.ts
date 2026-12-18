import {
  test,
  expect,
  home,
  click,
  answer,
  routine,
  encode,
  importRoutines,
  type Page,
} from "./fixtures";

test("report blocked IndexedDB at startup", async ({ page: p }) => {
  await p.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException("Storage disabled", "SecurityError");
    };
  });
  await p.goto("/");
  await expect(p.getByText(/Unable to open Repiit/)).toBeVisible();
  await expect(p.locator("article")).toHaveCount(0);
});

async function failWrite(p: Page, action: string) {
  await p.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function () {
      IDBObjectStore.prototype.put = original;
      throw new DOMException("Full", "QuotaExceededError");
    };
  });
  const warning = p.waitForEvent("dialog");
  answer(p);
  await click(p, action);
  expect((await warning).message()).toContain("Could not save");
}
test("failed workout and exercise saves preserve drafts and allow retry", async ({
  page: p,
}) => {
  await home(p);
  await p.locator("article .summary").first().click();
  await p.getByLabel("Workout Name").fill("Retry workout");
  await failWrite(p, "Save");
  await expect(p.getByLabel("Workout Name")).toHaveValue("Retry workout");
  await click(p, "Save");
  await expect(p.locator("article").first()).toContainText("Retry workout");
  await click(p, "Exercises");
  await click(p, "New Exercise");
  await p.getByLabel("Exercise Name").fill("Retry exercise");
  await failWrite(p, "Save");
  await expect(p.getByLabel("Exercise Name")).toHaveValue("Retry exercise");
  await click(p, "Save");
  await expect(p.locator("dialog")).toHaveCount(0);
  await p.reload();
  await expect(p.locator("article").first()).toContainText("Retry workout");
  await click(p, "Exercises");
  await expect(
    p.getByRole("button", { name: /^Retry exercise/ }),
  ).toBeVisible();
});

test("invalid or partially valid imports never change existing data", async ({
  page: p,
}) => {
  await home(p);
  await click(p, "Settings");
  const w = routine("Good");
  const first = w.rounds[0],
    e = first.exercises[0];
  const bad = [
    { ...w, leadInTime: "0:60" },
    { ...w, rounds: [] },
    { ...w, rounds: [{ ...first, sets: "0" }] },
    ...[
      { ...e, timed: "yes" },
      { ...e, workDuration: "0:0" },
      { ...e, timed: false, reps: "-1" },
      { ...e, restDuration: "-1:10" },
    ].map((item) => ({ ...w, rounds: [{ ...first, exercises: [item] }] })),
  ];
  for (const value of [
    "***",
    btoa("bad json"),
    encode([]),
    encode({}),
    ...bad.map((item) => encode([w, item])),
  ]) {
    await click(p, "Export");
    await expect(p.getByRole("status")).toContainText("Copy");
    await p.getByLabel("Workout backup").fill(value);
    await click(p, "Import");
    await expect(p.getByRole("status")).toContainText("Invalid");
  }
  await click(p, "Close");
  await p.reload();
  await expect(p.locator("article")).toHaveCount(5);
});

test("Unicode backup, independent copies, regenerated IDs and retry after quota failure", async ({
  page: p,
}) => {
  await home(p);
  const w = routine("Énergie 🏋️");
  await click(p, "Settings");
  const backup = p.getByLabel("Workout backup");
  await backup.fill(encode([w]));
  await failWrite(p, "Import");
  await expect(backup).toHaveValue(encode([w]));
  await click(p, "Import");
  await expect(p.getByRole("status")).toContainText("1 workouts added");
  await click(p, "Export");
  const text = await backup.inputValue();
  const copy = JSON.parse(Buffer.from(text, "base64").toString()).at(-1);
  expect(copy.name).toBe(w.name);
  await backup.fill(encode([copy]));
  await click(p, "Import");
  await expect(backup).toHaveValue("");
  await click(p, "Export");
  const second = JSON.parse(
    Buffer.from(await backup.inputValue(), "base64").toString(),
  ).at(-1);
  expect(second.id).not.toBe(copy.id);
  expect(second.rounds[0].id).not.toBe(copy.rounds[0].id);
  expect(second.rounds[0].exercises[0].id).not.toBe(
    copy.rounds[0].exercises[0].id,
  );
  await click(p, "Close");
  await p.locator("article .summary").last().click();
  await p.getByLabel("Workout Name").fill("Copy");
  await click(p, "Save");
  await expect(p.locator("article").last()).toContainText("Copy");
  await p.reload();
  await expect(p.locator("article").nth(5)).toContainText(w.name);
});

test("cancel reset, then clear routines, library, settings and history across reload", async ({
  page: p,
}) => {
  await home(p);
  await importRoutines(p, routine("One", false));
  await click(p, "Play One");
  await click(p, "Done");
  await expect(p.getByText("Workout complete!")).toBeVisible();
  await click(p, "Done");
  await click(p, "History");
  await expect(p.locator(".card")).toHaveCount(1);
  await click(p, "Settings");
  await p.getByLabel("Voice guidance").click();
  await expect(p.getByLabel("Voice guidance")).not.toBeChecked();
  answer(p, false);
  await click(p, "Delete all data");
  await expect(p.getByRole("dialog")).toBeVisible();
  await click(p, "Close");
  await expect(p.locator(".card")).toHaveCount(1);
  await click(p, "Settings");
  answer(p);
  await click(p, "Delete all data");
  await expect(p.locator(".card")).toHaveCount(0);
  await p.reload();
  await expect(p.getByText("Create a workout to get started.")).toBeVisible();
  await click(p, "Exercises");
  await expect(p.getByText("No exercises found.")).toBeVisible();
  await click(p, "History");
  await expect(p.locator(".card")).toHaveCount(0);
  await click(p, "Settings");
  await expect(p.getByLabel("Voice guidance")).toBeChecked();
  await click(p, "Add 6 native workouts");
  await expect(p.getByRole("status")).toContainText("6 workouts added");
  await click(p, "Close");
  await click(p, "Workouts");
  await expect(p.locator("article")).toHaveCount(6);
  await click(p, "Play Monday - Legs");
  await click(p, "Skip");
  await expect(p.locator(".ring")).toContainText("20 reps");
});

test("saved data with an unknown icon and missing seconds still opens and plays", async ({
  page: p,
}) => {
  await home(p);
  // Simulate a pre-existing browser record outside the current editor's input constraints.
  await p.evaluate(async () => {
    const request = indexedDB.open("repiit");
    await new Promise<void>((resolve, reject) => {
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction("app", "readwrite");
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onabort = () => reject(tx.error);
        const store = tx.objectStore("app"),
          read = store.get("data");
        read.onsuccess = () => {
          const data = read.result;
          data.workouts[0].icon = 99;
          data.workouts[0].leadInTime = "1:";
          store.put(data, "data");
        };
      };
    });
  });
  await p.reload();
  await expect(p.locator("article").first()).toContainText("Full Body Blast");
  await click(p, "Play Full Body Blast");
  await expect(p.locator(".ring strong")).toHaveText("01:00");
  await expect(p.locator(".item")).toContainText("Jumping Jack");
});
