import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  checkBuildOutputs,
  formatBuildSmokeFailures,
} from "./build-output-smoke-lib.mjs";

test("checkBuildOutputs returns no failures for expected files and directories", () => {
  const root = createTempRoot();
  fs.mkdirSync(path.join(root, "dist"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "dist", "index.html"),
    "<app-root></app-root>",
  );
  fs.mkdirSync(path.join(root, "publish"));

  const failures = checkBuildOutputs(root, [
    {
      label: "index",
      relativePath: "dist/index.html",
      type: "file",
      mustContain: "<app-root",
    },
    {
      label: "publish",
      relativePath: "publish",
      type: "directory",
    },
  ]);

  assert.deepEqual(failures, []);
  assert.equal(
    formatBuildSmokeFailures(failures),
    "Production build smoke check passed.",
  );
});

test("checkBuildOutputs reports missing, wrong type, and content failures", () => {
  const root = createTempRoot();
  fs.mkdirSync(path.join(root, "actual-directory"));
  fs.writeFileSync(path.join(root, "actual-file.txt"), "hello");
  fs.writeFileSync(path.join(root, "index.html"), "<main></main>");

  const failures = checkBuildOutputs(root, [
    {
      label: "missing",
      relativePath: "missing.txt",
      type: "file",
    },
    {
      label: "wrong directory",
      relativePath: "actual-file.txt",
      type: "directory",
    },
    {
      label: "wrong file",
      relativePath: "actual-directory",
      type: "file",
    },
    {
      label: "content",
      relativePath: "index.html",
      type: "file",
      mustContain: "<app-root",
    },
  ]);

  assert.deepEqual(
    failures.map((failure) => failure.status),
    ["missing", "wrong-type", "wrong-type", "content-mismatch"],
  );
  assert.match(
    formatBuildSmokeFailures(failures),
    /Production build smoke check failed/,
  );
  assert.match(
    formatBuildSmokeFailures(failures),
    /missing\.txt was not created/,
  );
});

function createTempRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "telemetry-build-smoke-"));
}
