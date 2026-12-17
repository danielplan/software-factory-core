// What a factory does with an error nobody caught, such as one thrown in a
// timer of a background job. Kobble serves every project of the owner, so one
// job failing is said in the log and the rest goes on, instead of the whole
// factory (and every project in it) ending.

export function keepRunning(
  say: (line: string) => void = (line) => process.stderr.write(`${line}\n`),
): void {
  const report = (what: string) => (error: unknown) => {
    const text =
      error instanceof Error ? (error.stack ?? error.message) : String(error);
    say(`Kept running after ${what}: ${text}`);
  };
  process.on("uncaughtException", report("an error nobody caught"));
  process.on("unhandledRejection", report("a promise nobody handled"));
}
