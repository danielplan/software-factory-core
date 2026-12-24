// What the launcher's tests wait with: a free port, and a light to change.
export { freePort } from "../../../../scripts/test-ports.ts";

export async function until(check: () => boolean, ms = 5000): Promise<void> {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error("waited too long");
    await new Promise((done) => setTimeout(done, 50));
  }
}
