import { spawn } from "node:child_process";
import process from "node:process";

import {
  createDevProcessSpecs,
  formatDevStartupMessage,
  prefixOutput,
  resolveDevServerSettings,
} from "./start-dev-lib.mjs";

const settings = resolveDevServerSettings(process.env);
const specs = createDevProcessSpecs(process.cwd(), settings);
const children = [];
let stopping = false;

console.log(formatDevStartupMessage(settings));

for (const spec of specs) {
  const child = spawn(spec.command, spec.args, {
    cwd: spec.cwd,
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });

  children.push(child);
  child.stdout.on("data", (chunk) =>
    writePrefixed(process.stdout, spec.name, chunk),
  );
  child.stderr.on("data", (chunk) =>
    writePrefixed(process.stderr, spec.name, chunk),
  );
  child.on("exit", (code, signal) => {
    if (stopping) {
      return;
    }

    const status = signal ? `signal ${signal}` : `code ${code}`;
    console.error(
      `[dev] ${spec.name} exited with ${status}; stopping remaining process.`,
    );
    stopChildren("SIGTERM");
    process.exitCode = code && code > 0 ? code : 1;
  });
}

process.on("SIGINT", () => stopChildren("SIGINT"));
process.on("SIGTERM", () => stopChildren("SIGTERM"));

function writePrefixed(stream, name, chunk) {
  const text = prefixOutput(name, chunk.toString());

  if (text.length > 0) {
    stream.write(`${text}\n`);
  }
}

function stopChildren(signal) {
  stopping = true;

  for (const child of children) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
}
