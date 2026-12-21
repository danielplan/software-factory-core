// A separate process writing runs, for the concurrent-writers test.
import { BuildRun } from "../src/extensions/factory/builder/build-runs.ts";

const [file = "", first = "0", count = "0"] = process.argv.slice(2);
for (let i = 0; i < Number(count); i++) {
  const run = new BuildRun(file, Number(first) + i, undefined, "w" + first);
  run.begin("implement");
  run.end("passed", null);
  run.finish();
}
