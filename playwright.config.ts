import { defineConfig } from "@playwright/test";
const coverage = process.env.E2E_COVERAGE === "1";
const port = coverage ? 5174 : 5173;
const url = `http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: "tests",
  timeout: 20000,
  expect: { timeout: 3500 },
  use: { baseURL: url },
  projects: [
    { name: "desktop", use: { viewport: { width: 1360, height: 910 } } },
    {
      name: "mobile",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort ${coverage ? "--mode coverage" : ""}`,
    url: url,
    reuseExistingServer: !coverage,
  },
});
