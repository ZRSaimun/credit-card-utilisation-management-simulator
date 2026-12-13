import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/pwa",
  testMatch: "**/*.e2e.ts",
  timeout: 60000,
  use: { browserName: "chromium", baseURL: "http://127.0.0.1:4174/credit-card-utilisation-management-simulator/", viewport: { width: 390, height: 844 } },
  webServer: { command: "npx vite preview --host 127.0.0.1 --port 4174", url: "http://127.0.0.1:4174/credit-card-utilisation-management-simulator/", reuseExistingServer: false },
});
