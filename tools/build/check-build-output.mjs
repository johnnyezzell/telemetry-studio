import {
  checkBuildOutputs,
  formatBuildSmokeFailures,
} from "./build-output-smoke-lib.mjs";

const failures = checkBuildOutputs(process.cwd());
const message = formatBuildSmokeFailures(failures);

if (failures.length > 0) {
  console.error(message);
  process.exitCode = 1;
} else {
  console.log(message);
}
