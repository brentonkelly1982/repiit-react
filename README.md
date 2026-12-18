# Repiit Web

A responsive workout builder and player using React, TypeScript, Vite and IndexedDB.

Use Node 22.15 or newer. Run `npm ci`, then `npm run dev`. Open the localhost URL printed by Vite. Use HTTPS when hosting the app so browser APIs such as screen wake lock and crypto.randomUUID are available.

- Click a workout name to edit it or the green play button to begin. Reorder by dragging or using the arrow controls in the options menu.
- Timed steps advance automatically. For repetition exercises, press Done after the set. The final exercise of each set uses the workout's rest between rounds in place of the exercise rest.
- An exercise chosen from the library is copied into a routine. Editing or deleting the library entry leaves saved routines unchanged.
- Settings can add the original six native workouts. The initial five workouts use the names and counts in the design, with example exercise sequences.
- Settings exports a Base64 string containing the workout array. Import appends copies with new IDs. History, library-only entries and preferences stay in the current browser profile and origin. Clearing site data deletes them.
- Voice options and screen wake lock depend on browser and device support. The web app does not connect to native store subscriptions.

Run `npm run build` for type checking and production output in `dist`. Run `npx playwright install chromium` once, then `npm test` for desktop and mobile Chromium tests.

## End-to-end coverage

- `npm test` runs every scenario against desktop and mobile Chromium profiles.
- `npm run testUi` opens Playwright UI Mode with headed browsers.
- `npm run test:coverage` runs the same suite against an instrumented Vite server on port 5174. It prints the totals and writes a source-level HTML report to `coverage/index.html` and JSON to `coverage/coverage-final.json`. The command fails on any failed test, missing source file or coverage below 100% for functions, statements, lines or branches in `src/**/*.ts` and `src/**/*.tsx`.

Use the shared test fixture in `tests/fixtures.ts` for new scenarios. It fails on uncaught browser errors and carries Istanbul counters across reloads inside each isolated test. Normal development and production builds have no instrumentation.

Tests use real IndexedDB for persistence. Selected cases simulate browser storage errors, speech synthesis and wake lock behavior. Playwright's clock advances workout timers deterministically. Mobile runs emulate a phone in Chromium. Physical devices, audible speech and OS power behavior need separate verification.
