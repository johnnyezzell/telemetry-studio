import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  collectSafetyFiles,
  formatSafetyFindings,
  scanSafetyFiles,
  scanText,
} from "./sample-data-safety-lib.mjs";

test("scanText returns no findings for sanitized sample identifiers", () => {
  const findings = scanText(
    [
      "('steam:sample-1001', 'sample-steam-1001', 'sample-session-basilisk-002')",
      '{"stackHash": "sample-stack-0001"}',
    ].join("\n"),
    "db/seeds/sample.sql",
  );

  assert.deepEqual(findings, []);
  assert.equal(
    formatSafetyFindings(findings),
    "Sample-data safety check passed.",
  );
});

test("scanText reports secret-looking and identifying values with locations", () => {
  const text = [
    "https://example.supabase.co",
    "service_role",
    "76561198000000000",
    "eyJheaderabc.eyJpayload.secretpart",
    "api_key=abc",
    "password: hunter2",
    "tester@example.com",
    "/Users/private/dev.log",
    "C:\\Users\\Private\\trace.txt",
  ].join("\n");

  const findings = scanText(text, "db/seeds/leaky.sql");

  assert.deepEqual(
    findings.map((finding) => finding.ruleId),
    [
      "supabase-url",
      "service-role",
      "raw-steam-id",
      "jwt",
      "api-key",
      "password-assignment",
      "email-address",
      "local-user-path",
      "local-user-path",
    ],
  );
  assert.equal(findings[0].line, 1);
  assert.equal(findings[0].column, 1);
  assert.match(
    formatSafetyFindings(findings),
    /Sample-data safety check failed/,
  );
  assert.match(
    formatSafetyFindings(findings),
    /db\/seeds\/leaky\.sql:1:1 supabase-url/,
  );
});

test("scanText treats custom non-global rules as repeatable checks", () => {
  const findings = scanText("leak leak", "sample.sql", [
    {
      id: "custom",
      description: "custom rule",
      pattern: /leak/,
    },
  ]);

  assert.equal(findings.length, 2);
  assert.deepEqual(
    findings.map((finding) => finding.column),
    [1, 6],
  );
});

test("collectSafetyFiles recursively collects files and skips missing targets", () => {
  const root = createTempRoot();
  fs.mkdirSync(path.join(root, "db", "seeds"), { recursive: true });
  fs.mkdirSync(path.join(root, "db", "empty"), { recursive: true });
  fs.writeFileSync(path.join(root, "db", "seeds", "001.sql"), "safe");
  fs.writeFileSync(path.join(root, "db", "seeds", "002.sql"), "safe");

  const files = collectSafetyFiles(root, ["db/seeds", "db/missing"]);

  assert.deepEqual(
    files.map((file) => path.relative(root, file)),
    [path.join("db", "seeds", "001.sql"), path.join("db", "seeds", "002.sql")],
  );
});

test("scanSafetyFiles scans configured files", () => {
  const root = createTempRoot();
  fs.mkdirSync(path.join(root, "db", "seeds"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "db", "seeds", "001.sql"),
    "bearer secret-token",
  );

  const findings = scanSafetyFiles(root, ["db/seeds"]);

  assert.equal(findings.length, 1);
  assert.equal(findings[0].filePath, path.join("db", "seeds", "001.sql"));
  assert.equal(findings[0].ruleId, "api-key");
});

function createTempRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "telemetry-safety-"));
}
