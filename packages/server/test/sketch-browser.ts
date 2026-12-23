import type { TestContext } from "node:test";
import type { Browser } from "playwright-core";

// The computer's Chrome, else Playwright's browser; none: the test is skipped.
export async function browserOr(t: TestContext): Promise<Browser | null> {
  const { chromium } = await import("playwright-core");
  for (const channel of ["chrome", undefined])
    try {
      return await chromium.launch(channel ? { channel } : {});
    } catch {
      // Try the next one.
    }
  t.skip("no browser on this computer");
  return null;
}
