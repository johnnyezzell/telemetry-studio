import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";

import {
  createDevProcessSpecs,
  formatDevStartupMessage,
  prefixOutput,
  resolveDevServerSettings,
} from "./start-dev-lib.mjs";

test("resolveDevServerSettings uses default API and web addresses", () => {
  assert.deepEqual(resolveDevServerSettings(), {
    apiUrl: "http://127.0.0.1:5150",
    webHost: "127.0.0.1",
    webPort: "4200",
    webUrl: "http://127.0.0.1:4200",
  });
});

test("resolveDevServerSettings accepts trimmed environment overrides", () => {
  assert.deepEqual(
    resolveDevServerSettings({
      TELEMETRY_STUDIO_API_URL: " http://0.0.0.0:6000 ",
      TELEMETRY_STUDIO_WEB_HOST: " 0.0.0.0 ",
      TELEMETRY_STUDIO_WEB_PORT: " 4300 ",
    }),
    {
      apiUrl: "http://0.0.0.0:6000",
      webHost: "0.0.0.0",
      webPort: "4300",
      webUrl: "http://0.0.0.0:4300",
    },
  );
});

test("resolveDevServerSettings ignores blank environment overrides", () => {
  assert.deepEqual(
    resolveDevServerSettings({
      TELEMETRY_STUDIO_API_URL: " ",
      TELEMETRY_STUDIO_WEB_HOST: "",
      TELEMETRY_STUDIO_WEB_PORT: "  ",
    }),
    {
      apiUrl: "http://127.0.0.1:5150",
      webHost: "127.0.0.1",
      webPort: "4200",
      webUrl: "http://127.0.0.1:4200",
    },
  );
});

test("createDevProcessSpecs builds API and web commands from the repository root", () => {
  const root = path.join("workspace", "telemetry-studio");
  const specs = createDevProcessSpecs(root, {
    apiUrl: "http://127.0.0.1:5151",
    webHost: "127.0.0.1",
    webPort: "4300",
  });

  assert.deepEqual(specs, [
    {
      name: "api",
      command: "dotnet",
      args: [
        "run",
        "--project",
        path.join(root, "src/api/TelemetryStudio.Api.csproj"),
        "--urls",
        "http://127.0.0.1:5151",
      ],
      cwd: root,
    },
    {
      name: "web",
      command: "npm",
      args: [
        "run",
        "start",
        "--prefix",
        path.join(root, "src/web"),
        "--",
        "--host",
        "127.0.0.1",
        "--port",
        "4300",
      ],
      cwd: root,
    },
  ]);
});

test("formatDevStartupMessage includes both URLs and stop guidance", () => {
  const message = formatDevStartupMessage({
    apiUrl: "http://127.0.0.1:5150",
    webUrl: "http://127.0.0.1:4200",
  });

  assert.match(message, /Starting Telemetry Studio/);
  assert.match(message, /API: http:\/\/127\.0\.0\.1:5150/);
  assert.match(message, /Web: http:\/\/127\.0\.0\.1:4200/);
  assert.match(message, /Ctrl\+C/);
});

test("prefixOutput prefixes non-empty lines", () => {
  assert.equal(
    prefixOutput("api", "ready\n\nlistening\n"),
    "[api] ready\n[api] listening",
  );
});
