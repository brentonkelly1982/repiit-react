import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { createInstrumenter } from "istanbul-lib-instrument";
import { resolve } from "node:path";

export default defineConfig(({ mode }) => ({
  plugins: [
    mode === "coverage" && {
      name: "repiit-coverage",
      enforce: "pre",
      transform(source, id) {
        const file = id.split("?")[0];
        if (!file.startsWith(resolve("src") + "/") || !/[.]tsx?$/.test(file))
          return;
        const instrument = createInstrumenter({
          esModules: true,
          parserPlugins: file.endsWith("tsx")
            ? ["typescript", "jsx"]
            : ["typescript"],
          produceSourceMap: true,
        });
        return {
          code: instrument.instrumentSync(source, file),
          map: JSON.stringify(instrument.lastSourceMap()),
        };
      },
    },
    react(),
  ],
}));
