// Playwright config of every game. Games have no config of their own: npm test -- <slug>
// (scripts/run.js) runs Playwright in games/<slug>/ with this file. Paths are therefore
// relative to the game folder (GAME_DIR), not to this file.
//
// Tests run against the built site (npm run build) in Desktop Chrome and on a phone (Pixel 7),
// served under its path prefix like GitHub Pages (hostelgames-serve).
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";
import { GAME_DIR, site } from "../lib/game.js";

// Important, because a server already running on the port is reused (outside CI).
const PORT = Number(process.env.PORT ?? 8080);

export default defineConfig({
  testDir: join(GAME_DIR, "tests"),
  outputDir: join(GAME_DIR, "test-results"),
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // CI runners are small and only run tests: use every core (default is half).
  workers: process.env.CI ? "100%" : undefined,
  reporter: process.env.CI ? [["list"], ["html", { open: "never", outputFolder: join(GAME_DIR, "playwright-report") }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}${site.pathPrefix}`,
    screenshot: "only-on-failure",
    trace: "off",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `node ${JSON.stringify(fileURLToPath(new URL("../scripts/serve.js", import.meta.url)))} _site ${site.pathPrefix}`,
    cwd: GAME_DIR,
    env: { PORT: String(PORT) },
    url: `http://localhost:${PORT}${site.pathPrefix}`,
    reuseExistingServer: !process.env.CI,
  },
});
