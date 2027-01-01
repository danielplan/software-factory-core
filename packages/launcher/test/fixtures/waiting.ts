// What the launcher's tests wait with: a free port, and a light to change.
export { freePort } from "../../../../scripts/test-ports.ts";

// Looks again and again until it is so. A busy computer takes seconds to say
// who holds a port, so the limit is far above what a quiet one needs: a test
// that passes goes on as soon as it has happened. Measured with a clock a test
// cannot stop by mocking Date.
export async function until(
  check: () => boolean | Promise<boolean>,
  ms = 90_000,
): Promise<void> {
  const end = performance.now() + ms;
  while (!(await check())) {
    if (performance.now() > end) throw new Error("waited too long");
    await new Promise((done) => setTimeout(done, 50));
  }
}
