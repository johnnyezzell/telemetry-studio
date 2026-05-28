import fs from "node:fs";
import path from "node:path";

export const defaultBuildOutputs = [
  {
    label: "Angular browser index",
    relativePath: "src/web/dist/web/browser/index.html",
    type: "file",
    mustContain: "<app-root",
  },
  {
    label: "Angular browser assets",
    relativePath: "src/web/dist/web/browser",
    type: "directory",
  },
  {
    label: "API publish assembly",
    relativePath: "artifacts/api-publish/TelemetryStudio.Api.dll",
    type: "file",
  },
];

export function checkBuildOutputs(
  rootDirectory,
  outputs = defaultBuildOutputs,
) {
  return outputs
    .map((output) => validateOutput(rootDirectory, output))
    .filter((result) => result.status !== "ok");
}

export function formatBuildSmokeFailures(failures) {
  if (failures.length === 0) {
    return "Production build smoke check passed.";
  }

  const details = failures.map(
    (failure) => `- ${failure.label}: ${failure.message}`,
  );
  return ["Production build smoke check failed:", ...details].join("\n");
}

function validateOutput(rootDirectory, output) {
  const absolutePath = path.join(rootDirectory, output.relativePath);

  if (!fs.existsSync(absolutePath)) {
    return {
      label: output.label,
      status: "missing",
      message: `${output.relativePath} was not created.`,
    };
  }

  const stat = fs.statSync(absolutePath);
  if (output.type === "directory" && !stat.isDirectory()) {
    return {
      label: output.label,
      status: "wrong-type",
      message: `${output.relativePath} is not a directory.`,
    };
  }

  if (output.type === "file" && !stat.isFile()) {
    return {
      label: output.label,
      status: "wrong-type",
      message: `${output.relativePath} is not a file.`,
    };
  }

  if (
    output.mustContain &&
    !fs.readFileSync(absolutePath, "utf8").includes(output.mustContain)
  ) {
    return {
      label: output.label,
      status: "content-mismatch",
      message: `${output.relativePath} did not contain ${output.mustContain}.`,
    };
  }

  return {
    label: output.label,
    status: "ok",
    message: `${output.relativePath} is present.`,
  };
}
