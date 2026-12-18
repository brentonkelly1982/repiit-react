import { test as base, expect, type Page } from "@playwright/test";
import { writeFile } from "node:fs/promises";
declare global {
  interface Window {
    __coverage__?: object;
  }
}
export const test = base.extend({
  page: async ({ page }, use, info) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const coverage = process.env.E2E_COVERAGE === "1";
    if (coverage)
      await page.addInitScript(() => {
        // Keep counters across full reloads in this isolated test context.
        const previous = sessionStorage.getItem("playwright-coverage");
        if (previous) window.__coverage__ = JSON.parse(previous);
        addEventListener("pagehide", () =>
          sessionStorage.setItem(
            "playwright-coverage",
            JSON.stringify(window.__coverage__ ?? {}),
          ),
        );
      });
    await use(page);
    if (coverage) {
      const counts = await page.evaluate(() => window.__coverage__);
      if (!counts) throw Error("Coverage instrumentation missing");
      await writeFile(
        info.outputPath("browser-coverage.json"),
        JSON.stringify(counts),
      );
    }
    expect(errors).toEqual([]);
  },
});
export { expect, type Page };
export const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).last();
export const click = (p: Page, name: string) => button(p, name).click();
export const home = async (p: Page) => {
  await p.goto("/");
  await expect(p.locator("article")).toHaveCount(5);
};
export function answer(p: Page, accept = true) {
  p.once("dialog", (d) => (accept ? d.accept() : d.dismiss()));
}

export function routine(name: string, timed = true) {
  return {
    name,
    leadInTime: "0:0",
    restBetweenRounds: "0:0",
    rounds: [
      {
        name: "Round",
        sets: "1",
        exercises: [
          {
            name: "Squat",
            timed,
            reps: timed ? "" : "8",
            workDuration: timed ? "0:12" : "",
            restDuration: "0:30",
          },
        ],
      },
    ],
  };
}
export const encode = (items: unknown) =>
  Buffer.from(JSON.stringify(items)).toString("base64");
export async function importRoutines(p: Page, ...items: unknown[]) {
  await click(p, "Settings");
  await p.getByLabel("Workout backup").fill(encode(items));
  await click(p, "Import");
  await expect(p.getByRole("status")).toContainText(
    items.length + " workouts added",
  );
  await click(p, "Close");
}
