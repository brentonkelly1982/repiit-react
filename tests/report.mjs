import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import coverage from "istanbul-lib-coverage";
import report from "istanbul-lib-report";
import reports from "istanbul-reports";
const map = coverage.createCoverageMap({});
for (const name of readdirSync("test-results", { recursive: true })) {
  if (name.endsWith("browser-coverage.json"))
    map.merge(JSON.parse(readFileSync(resolve("test-results", name), "utf8")));
}
const context = report.createContext({ dir: "coverage", coverageMap: map });
for (const format of ["text", "html", "json"])
  reports.create(format).execute(context);
for (const file of readdirSync("src", { recursive: true }).filter((path) =>
  /\.tsx?$/.test(path),
)) {
  const result = map.fileCoverageFor(resolve("src", file));
  for (const [key, hits] of Object.entries(result.f)) {
    if (!hits) {
      console.error("Uncalled function", file, result.fnMap[key].loc.start);
      process.exitCode = 1;
    }
  }
}

const summary = map.getCoverageSummary();
for (const metric of ["lines", "statements", "functions", "branches"]) {
  const { covered, total } = summary[metric];
  console.log(metric, covered + "/" + total);
  if (covered !== total) process.exitCode = 1;
}
