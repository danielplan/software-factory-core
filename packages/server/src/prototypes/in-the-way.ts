// What keeps the board from showing a page of a running prototype, as the
// board opens it (no cookies, in a frame of another address): the page sends
// it to a sign-in page, or the app says it may not be shown in a frame. Null
// when nothing is in the way, or when the page cannot be asked.
export async function inTheWay(address: string): Promise<string | null> {
  try {
    const reply = await fetch(address, {
      redirect: "manual",
      signal: AbortSignal.timeout(4000),
    });
    const to =
      reply.status >= 300 && reply.status < 400
        ? (reply.headers.get("location") ?? "")
        : "";
    if (SIGN_IN.test(new URL(to || address, address).pathname))
      return "It opens on a sign-in page: the start command should sign the prototype in by itself, on every page.";
    if (framedNot(reply.headers))
      return "The app does not let itself be shown inside the board: the start command should allow it for prototypes.";
    return null;
  } catch {
    return null;
  }
}

const SIGN_IN = /(^|\/)(log-?in|sign-?in|signin|auth)(\/|$)/i;

// X-Frame-Options, or a frame-ancestors that names no other address.
function framedNot(headers: Headers): boolean {
  const old = (headers.get("x-frame-options") ?? "").toLowerCase();
  if (old.includes("deny") || old.includes("sameorigin")) return true;
  const policy = headers.get("content-security-policy") ?? "";
  const ancestors = /frame-ancestors([^;,]*)/i.exec(policy)?.[1];
  if (ancestors === undefined) return false;
  return !/(\*|https?:)/i.test(ancestors);
}
