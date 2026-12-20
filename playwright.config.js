import { defineConfig } from "@playwright/test";
import path from "node:path";
import os from "node:os";
export default defineConfig({
  testDir: "./tests/browser",
  outputDir: path.join(
    process.env.LOCALAPPDATA || os.tmpdir(),
    "IBMS",
    "test-results",
  ),
  workers: 1,
  use: { baseURL: "http://127.0.0.1:5173", headless: true, channel: "chrome" },
  reporter: "list",
});
