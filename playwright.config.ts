import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";

const port = 3100;
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npx tsx tests/e2e/serve.ts",
    url: `http://localhost:${port}/login`,
    timeout: 240_000,
    env: { E2E_PORT: String(port) },
  },
});
