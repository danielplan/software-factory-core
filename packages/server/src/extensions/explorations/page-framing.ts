// Whether a web page lets itself be shown inside another page (in a frame
// on the board's link card). The server asks the page once, when its link
// is added, and reads two of its answer's headers: X-Frame-Options (any
// value refuses: DENY and SAMEORIGIN both shut the board out) and the
// frame-ancestors rule of its Content-Security-Policy, which lets us in
// only when it allows anyone (*) or any plain http page (the factory runs
// at http://localhost). A page that cannot be reached, answers with a
// problem or ends up on a private network is not framed: the card shows
// its photo instead.

import { onTheWeb } from "./link-preview.ts";

// How a page is asked: the web unless a test says.
export type Ask = (url: string) => Promise<Response>;
export type MayFrame = (url: string) => Promise<boolean>;

const ASK_MS = 5000;

// What the page's answer says about being framed.
export function framingAllowed(headers: Headers): boolean {
  if (headers.get("x-frame-options")?.trim()) return false;
  const policies = (headers.get("content-security-policy") ?? "")
    .split(/[;,]/)
    .map((one) => one.trim().toLowerCase().split(/\s+/));
  // Each policy that names frame-ancestors has to let us in.
  return policies
    .filter((one) => one[0] === "frame-ancestors")
    .every((one) => one.includes("*") || one.includes("http:"));
}

const askTheWeb: Ask = (url) =>
  fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(ASK_MS),
    headers: { "user-agent": "Mozilla/5.0 (Kobble)" },
  });

export function mayFrameWith(ask: Ask): MayFrame {
  return async (url) => {
    if (!onTheWeb(url)) return false;
    try {
      const answer = await ask(url);
      void answer.body?.cancel().catch(() => undefined);
      // A page that moved somewhere private is not shown either.
      const landed = answer.url || url;
      return answer.ok && onTheWeb(landed) && framingAllowed(answer.headers);
    } catch {
      return false;
    }
  };
}

export const mayFrame: MayFrame = mayFrameWith(askTheWeb);
