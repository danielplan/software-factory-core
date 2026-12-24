// What every test run has: the full one (test.mjs) and one file
// (test-file.mjs), so their limits and setup cannot drift apart.
export const TEST_FLAGS = [
  "--experimental-strip-types",
  "--disable-warning=ExperimentalWarning",
  "--test-force-exit",
  "--test-timeout=120000",
  "--import",
  "./scripts/test-setup.mjs",
];
