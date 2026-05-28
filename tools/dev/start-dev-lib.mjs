import path from "node:path";

export const defaultDevServerSettings = {
  apiUrl: "http://127.0.0.1:5150",
  webHost: "127.0.0.1",
  webPort: "4200",
};

export function resolveDevServerSettings(env = {}) {
  const apiUrl = normalizeSetting(
    env.TELEMETRY_STUDIO_API_URL,
    defaultDevServerSettings.apiUrl,
  );
  const webHost = normalizeSetting(
    env.TELEMETRY_STUDIO_WEB_HOST,
    defaultDevServerSettings.webHost,
  );
  const webPort = normalizeSetting(
    env.TELEMETRY_STUDIO_WEB_PORT,
    defaultDevServerSettings.webPort,
  );

  return {
    apiUrl,
    webHost,
    webPort,
    webUrl: `http://${webHost}:${webPort}`,
  };
}

export function createDevProcessSpecs(
  rootDirectory,
  settings = defaultDevServerSettings,
) {
  return [
    {
      name: "api",
      command: "dotnet",
      args: [
        "run",
        "--project",
        path.join(rootDirectory, "src/api/TelemetryStudio.Api.csproj"),
        "--urls",
        settings.apiUrl,
      ],
      cwd: rootDirectory,
    },
    {
      name: "web",
      command: "npm",
      args: [
        "run",
        "start",
        "--prefix",
        path.join(rootDirectory, "src/web"),
        "--",
        "--host",
        settings.webHost,
        "--port",
        settings.webPort,
      ],
      cwd: rootDirectory,
    },
  ];
}

export function formatDevStartupMessage(settings) {
  return [
    "Starting Telemetry Studio development servers...",
    `API: ${settings.apiUrl}`,
    `Web: ${settings.webUrl}`,
    "Press Ctrl+C to stop both processes.",
  ].join("\n");
}

export function prefixOutput(name, text) {
  return text
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .map((line) => `[${name}] ${line}`)
    .join("\n");
}

function normalizeSetting(value, fallback) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : fallback;
}
