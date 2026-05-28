import {
  formatSafetyFindings,
  scanSafetyFiles,
} from "./sample-data-safety-lib.mjs";

const findings = scanSafetyFiles(process.cwd());
const message = formatSafetyFindings(findings);

if (findings.length > 0) {
  console.error(message);
  process.exitCode = 1;
} else {
  console.log(message);
}
