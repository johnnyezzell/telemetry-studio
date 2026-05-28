import { defineConfig, devices } from "@playwright/test";

const reporters = process.env["CI"]
  ? [
      ["list"],
      ["junit", { outputFile: "test-results/e2e-junit.xml" }],
      ["html", { open: "never" }],
    ]
  : [["list"], ["html", { open: "never" }]];

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  retries: process.env["CI"] ? 2 : 0,
  reporter: reporters,
  use: {
    baseURL: "http://127.0.0.1:4200",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "retain-on-failure",
  },
  webServer: [
    {
      command:
        "dotnet run --project ../../src/api/TelemetryStudio.Api.csproj --urls http://127.0.0.1:5150",
      url: "http://127.0.0.1:5150/api/health",
      reuseExistingServer: !process.env["CI"],
      timeout: 120_000,
    },
    {
      command:
        "npm run start --prefix ../../src/web -- --host 127.0.0.1 --port 4200",
      url: "http://127.0.0.1:4200",
      reuseExistingServer: !process.env["CI"],
      timeout: 120_000,
    },
  ],
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
