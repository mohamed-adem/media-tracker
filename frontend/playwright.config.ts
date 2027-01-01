import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3187";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  use: {
    baseURL,
    serviceWorkers: "block",
  },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3187",
    url: baseURL,
  },
});
