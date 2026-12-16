// A test reporter for scripts/verify-kobble.ts: the files whose tests failed,
// one to a line, so a recheck runs only those.

export default async function* failedTests(source) {
  const files = new Set();
  for await (const event of source)
    if (event.type === "test:fail" && event.data.file)
      files.add(event.data.file);
  yield [...files].join("\n");
}
