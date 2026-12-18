import { test, expect, click, home, button, answer } from "./fixtures";
test.beforeEach(async ({ page }) => home(page));

test("cancel nested drafts and reject missing names, empty rounds and invalid counts", async ({
  page: p,
}) => {
  await click(p, "New Workout");
  await expect(button(p, "Save")).toBeDisabled();
  await p.getByLabel("Workout Name").fill("Draft");
  await expect(button(p, "Save")).toBeDisabled();
  await click(p, "Add Round");
  await expect(button(p, "Save")).toBeDisabled();
  await click(p, "Add Exercise");
  await click(p, "Cancel");
  await expect(p.getByLabel("Round Name")).toBeVisible();
  await click(p, "Add Exercise");
  await p.getByLabel("Exercise Name").fill("   ");
  await click(p, "Save");
  await expect(p.locator("input:invalid")).toHaveCount(1);
  await p.getByLabel("Exercise Name").fill("Draft exercise");
  await p.getByLabel("Work Duration seconds").fill("0");
  await expect(p.getByRole("alert")).toContainText("positive");
  await p.getByLabel("Work Duration minutes").fill("1");
  await p.getByLabel("Rest Duration seconds").fill("60");
  await click(p, "Save");
  await expect(p.locator("input:invalid")).toHaveCount(1);
  await p.getByLabel("Rest Duration seconds").fill("0");
  await click(p, "Save");
  await p.getByLabel("Round Name").fill(" ");
  await expect(button(p, "Save")).toBeDisabled();
  await p.getByLabel("Round Name").fill("New round");
  for (const n of ["0", "1000", "1.5"]) {
    await p.getByLabel("Sets", { exact: true }).fill(n);
    await expect(button(p, "Save")).toBeDisabled();
  }
  await click(p, "Cancel");
  await expect(button(p, "Save")).toBeDisabled();
  await p.keyboard.press("Escape");
  await expect(p.locator("dialog")).toHaveCount(0);
  await click(p, "Exercises");
  await p.getByRole("searchbox").fill("Draft exercise");
  await expect(p.getByText("No exercises found.")).toBeVisible();
});

test("edit icons, timings and names, reorder and remove rounds, add a library copy", async ({
  page: p,
}) => {
  await p.locator("article .summary").first().click();
  await click(p, "Fire");
  await p.getByLabel("Lead In Time minutes").fill("1");
  await p.getByLabel("Rest Between Rounds minutes").fill("2");
  await p.getByLabel("Lead In Time seconds").fill("60");
  await expect(button(p, "Save")).toBeDisabled();
  await p.getByLabel("Lead In Time seconds").fill("5");
  await click(p, "Delete Round 3");
  const rows = p.locator("dialog").last().locator(".item");
  await rows.first().getByLabel("Move down").click();
  await expect(rows.first()).toContainText("Round 2");
  await rows.last().getByLabel("Move up").click();
  await expect(rows.first()).toContainText("Round 1");
  await rows.first().locator(".label").click();
  await p.getByLabel("Round Name").fill("Warmup");
  await rows.first().getByLabel("Move down").click();
  await expect(rows.first()).toContainText("Burpee");
  await rows.first().locator(".label").click();
  await p.getByLabel("Exercise Name").fill("Power burpee");
  await p.getByLabel("Work Duration seconds").fill("12");
  await p.getByLabel("Rest Duration minutes").fill("1");
  await click(p, "Save");
  await expect(rows.first()).toContainText("Work 00:12 · Rest 01:20");
  await click(p, "Save");
  await click(p, "Save");
  await expect(p.locator("dialog")).toHaveCount(0);
  await p.reload();
  await expect(p.locator("article").first()).toContainText("2 Rounds");
  await p.locator("article .summary").first().click();
  await expect(button(p, "Fire")).toHaveAttribute("aria-pressed", "true");
  await expect(p.getByLabel("Rest Between Rounds minutes")).toHaveValue("2");
  await expect(rows.first()).toContainText("Warmup");
  await click(p, "Cancel");
  await click(p, "Play Full Body Blast");
  await expect(p.locator(".ring")).toContainText("01:05");
  await expect(p.locator(".item")).toContainText("Power burpee");
  answer(p);
  await click(p, "Close");
  await click(p, "Exercises");
  await p.getByRole("searchbox").fill(" POWER BURPEE ");
  await expect(p.locator(".card")).toHaveCount(1);
});

test("library edits and deletion leave existing workouts intact", async ({
  page: p,
}) => {
  await click(p, "Exercises");
  await click(p, "New Exercise");
  await click(p, "Cancel");
  await p.getByRole("searchbox").fill("jumping jack");
  await p.locator(".summary").first().click();
  await p.getByLabel("Exercise Name").fill("Jack variation");
  await p.getByLabel("Timed Exercise").uncheck();
  for (const n of ["0", "1000"]) {
    await p.getByLabel("Reps").fill(n);
    await click(p, "Save");
    await expect(p.locator("input:invalid")).toHaveCount(1);
  }
  await p.getByLabel("Reps").fill("23");
  await click(p, "Save");
  await expect(p.locator("dialog")).toHaveCount(0);
  await p.reload();
  await click(p, "Exercises");
  await p.getByRole("searchbox").fill("Jack variation");
  await expect(p.locator(".card")).toContainText("23 reps");
  answer(p, false);
  await click(p, "Delete Jack variation");
  await expect(p.locator(".card")).toHaveCount(1);
  answer(p);
  await click(p, "Delete Jack variation");
  await expect(p.getByText("No exercises found.")).toBeVisible();
  await p.locator(".brand").click();
  await click(p, "Play Full Body Blast");
  await expect(p.locator(".item")).toContainText("Jumping Jack");
});

test("workout options respect boundaries and cancelled deletion", async ({
  page: p,
}) => {
  await click(p, "Options for Full Body Blast");
  await expect(button(p, "Move up")).toBeDisabled();
  await click(p, "Close");
  await click(p, "Options for Core & Conditioning");
  await expect(button(p, "Move down")).toBeDisabled();
  answer(p, false);
  await click(p, "Delete workout");
  await click(p, "Move up");
  await expect(p.locator("article").nth(3)).toContainText(
    "Core & Conditioning",
  );
  await p.reload();
  await expect(p.locator("article").nth(3)).toContainText(
    "Core & Conditioning",
  );
});
test("drag workouts, rounds and exercises and retain the new order", async ({
  page: p,
}) => {
  const cards = p.locator("article");
  await cards.first().dragTo(cards.nth(1));
  await expect(cards.first()).toContainText("Strength Builder");
  await cards.first().locator(".summary").click();
  const rows = p.locator("dialog").last().locator(".item");
  await rows.first().dragTo(rows.nth(1));
  await expect(rows.first()).toContainText("Round 2");
  await rows.first().locator(".label").click();
  await rows.first().dragTo(rows.nth(1));
  await expect(rows.first()).toContainText("Push Up");
  await click(p, "Save");
  await click(p, "Save");
  await expect(p.locator("dialog")).toHaveCount(0);
  await p.reload();
  await expect(cards.first()).toContainText("Strength Builder");
  await click(p, "Play Strength Builder");
  await expect(p.locator(".item")).toContainText("Push Up");
});

test("external drops do not reorder cards or rounds, and the library placeholder preserves a draft", async ({
  page: p,
}) => {
  const external = await p.evaluateHandle(() => new DataTransfer());
  const first = p.locator("article").first();
  await first.dispatchEvent("drop", { dataTransfer: external });
  await expect(first).toContainText("Full Body Blast");
  await first.locator(".summary").click();
  const row = p.locator(".item").first();
  await row.dispatchEvent("drop", { dataTransfer: external });
  await expect(row).toContainText("Round 1");
  await row.locator(".label").click();
  await click(p, "Add Exercise");
  await p.getByLabel("Exercise Name").fill("New move");
  await p.getByRole("combobox").selectOption("");
  await expect(p.getByLabel("Exercise Name")).toHaveValue("New move");
  await click(p, "Close");
  await click(p, "Cancel");
  await click(p, "Cancel");
  await expect(p.locator("article").first()).toContainText("12 Exercises");
});
