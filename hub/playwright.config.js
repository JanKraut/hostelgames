// Playwright config of hostelgames.com (npm test -- hub, scripts/run.js). Like the games
// (packages/core/config/playwright.js): tests run against the built hub (npm run build -- hub) in
// Desktop Chrome and on a phone (Pixel 7), served under its path prefix like GitHub Pages.
import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";
import site from "./src/_data/site.js";

const HUB = fileURLToPath(new URL(".", import.meta.url));
const SERVE = fileURLToPath(new URL("../packages/core/scripts/serve.js", import.meta.url));
// Important, because a server already running on the port is reused (outside CI).
const PORT = Number(process.env.PORT ?? 8080);

export default defineConfig({
  testDir: `${HUB}tests`,
  outputDir: `${HUB}test-results`,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? "100%" : undefined,
  reporter: process.env.CI ? [["list"], ["html", { open: "never", outputFolder: `${HUB}playwright-report` }]] : "list",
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
    command: `node ${JSON.stringify(SERVE)} _site ${site.pathPrefix}`,
    cwd: HUB,
    env: { PORT: String(PORT) },
    url: `http://localhost:${PORT}${site.pathPrefix}`,
    reuseExistingServer: !process.env.CI,
  },
});
