import { test, expect, click, home } from "./fixtures";
test.beforeEach(async ({ page }) => home(page));
test("library, rounds, reps, history and persistence", async ({
  page: p,
}, info) => {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: info.outputPath("home.png") });
  expect(
    await p.evaluate(() => document.body.scrollWidth <= innerWidth),
  ).toBeTruthy();
  await click(p, "Exercises");
  await click(p, "New Exercise");
  await p.getByLabel("Exercise Name").fill("Test curl");
  await click(p, "Save");
  await expect(p.getByRole("dialog")).toHaveCount(0);
  await p.reload();
  await click(p, "Exercises");
  await p.getByPlaceholder("Search exercises...").fill("Test curl");
  await expect(p.locator(".card")).toHaveCount(1);
  await click(p, "Workouts");
  await click(p, "New Workout");
  await p.getByLabel("Workout Name").fill("Test day");
  await p.getByLabel("Lead In Time seconds").fill("0");
  await click(p, "Add Round");
  await click(p, "Add Exercise");
  await p.locator("select").selectOption({ label: "Test curl" });
  await p.getByLabel("Timed Exercise").uncheck();
  await click(p, "Save");
  await click(p, "Save");
  await click(p, "Save");
  await expect(p.locator("article")).toHaveCount(6);
  await p.reload();
  await click(p, "Play Test day");
  await expect(p.locator(".ring strong")).toHaveText("12 reps");
  await click(p, "Done");
  await expect(p.getByText("Workout complete!")).toBeVisible();
  await click(p, "Done");
  await p.reload();
  await click(p, "History");
  await expect(p.getByText("Test day")).toBeVisible();
});
test("timer, transitions and transport", async ({ page: p }) => {
  await p.clock.install();
  await click(p, "Play Full Body Blast");
  await click(p, "Pause");
  const time = await p.locator(".ring strong").innerText();
  await p.clock.fastForward(12000);
  await expect(p.locator(".ring strong")).toHaveText(time);
  await click(p, "Play");
  await p.clock.fastForward(11000);
  await expect(p.locator(".ring")).toContainText("Jumping Jack");
  await click(p, "Skip");
  await expect(p.locator(".ring")).toContainText("Rest");
  await click(p, "Back");
  await expect(p.locator(".ring")).toContainText("Jumping Jack");
});
test("duplicate, reorder, delete and restore native backups", async ({
  page: p,
}) => {
  await click(p, "Options for Full Body Blast");
  await click(p, "Move down");
  await expect(p.locator("article").first()).toContainText("Strength Builder");
  await click(p, "Options for Strength Builder");
  await click(p, "Duplicate");
  await expect(p.locator("article")).toHaveCount(6);
  await click(p, "Options for Strength Builder (copy)");
  p.once("dialog", (d) => d.accept());
  await click(p, "Delete workout");
  await click(p, "Settings");
  await click(p, "Export");
  await click(p, "Import");
  await expect(p.getByRole("status")).toContainText("5 workouts added");
  await click(p, "Add 6 native workouts");
  await click(p, "Close");
  await expect(p.locator("article")).toHaveCount(16);
  await p.reload();
  await expect(p.locator("article")).toHaveCount(16);
  await expect(p.getByText("Monday - Legs")).toBeVisible();
});
test("edit a timed workout and advance through set and round rests", async ({
  page: p,
}) => {
  await p.clock.install();
  await click(p, "Options for Full Body Blast");
  await click(p, "Edit workout");
  await p.getByLabel("Workout Name").fill("Intervals");
  await p.getByLabel("Rest Between Rounds seconds").fill("5");
  await p.getByRole("button", { name: /^Round 1/ }).click();
  for (const name of ["Jumping Jack", "Burpee", "Air Squat"])
    await click(p, "Delete " + name);
  await p.getByLabel("Sets", { exact: true }).fill("2");
  await click(p, "Save");
  await click(p, "Save");
  await click(p, "Play Intervals");
  await click(p, "Skip");
  await expect(p.locator(".ring")).toContainText("Mountain Climber");
  await click(p, "Skip");
  await expect(p.locator(".ring")).toContainText("Rest");
  await p.clock.fastForward(6000);
  await expect(p.getByText(/Set 2 of 2/)).toBeVisible();
  await click(p, "Skip");
  await expect(p.locator(".ring")).toContainText("Rest");
  await click(p, "Skip");
  await expect(p.getByText(/Round 2 of 3/)).toBeVisible();
});
test("reject invalid backup without replacing workouts", async ({
  page: p,
}) => {
  await click(p, "Settings");
  await p.getByLabel("Workout backup").fill(btoa('[{"name":"empty"}]'));
  await click(p, "Import");
  await expect(p.getByRole("status")).toContainText("Invalid");
  await click(p, "Close");
  await p.reload();
  await expect(p.locator("article")).toHaveCount(5);
});
