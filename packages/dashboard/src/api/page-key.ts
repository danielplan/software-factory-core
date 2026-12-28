// The key this browser presses the page's buttons with (the server's
// app/page-door.ts). The owner lets a browser in once: Kobble opens it at an
// address with a ticket after the #, the page trades that for the key and
// keeps it here. Without the key everything can be read and nothing pressed;
// the page then says so, with a button that lets this browser in
// (app/connect-notice.tsx).

export const PAGE_HEADER = "x-software-factory";

const KEPT = "kobble-page-key";
const TICKET = "#let-in=";
const HERE = new Set(["localhost", "127.0.0.1", "[::1]"]);

type Browser = {
  storage: Pick<Storage, "getItem" | "setItem">;
  location: Pick<Location, "hash" | "hostname" | "pathname" | "search">;
  // The address without its ticket.
  replace: (address: string) => void;
  fetch: typeof fetch;
};

const thisBrowser = (): Browser => ({
  storage: localStorage,
  location: window.location,
  replace: (address) => {
    window.history.replaceState(window.history.state, "", address);
  },
  fetch: window.fetch.bind(window),
});

// What a press sends. Without a key still something: a Kobble that is only
// tried asks for no key, only that its own page asks.
export function pageHeader(
  storage?: Pick<Storage, "getItem">,
): Record<string, string> {
  return { [PAGE_HEADER]: keptIn(storage) ?? "1" };
}

// A browser may be set to keep nothing; reading then fails.
function keptIn(storage?: Pick<Storage, "getItem">): string | null {
  try {
    return (storage ?? localStorage).getItem(KEPT);
  } catch {
    return null;
  }
}

// Whether this browser may press; null while it is not known.
let may: boolean | null = null;
const told = new Set<() => void>();

export const mayPressNow = (): boolean | null => may;
export function onMayPress(tell: () => void): () => void {
  told.add(tell);
  return () => told.delete(tell);
}
function nowMay(next: boolean | null): void {
  if (next === may) return;
  may = next;
  for (const tell of told) tell();
}

async function said<T>(
  browser: Browser,
  path: string,
  body?: unknown,
): Promise<T | null> {
  const headers = pageHeader(browser.storage);
  const response = await browser
    .fetch(`/api/page/${path}`, {
      headers,
      ...(body === undefined
        ? {}
        : { method: "POST", body: JSON.stringify(body) }),
    })
    .catch(() => null);
  return response?.ok ? ((await response.json()) as T) : null;
}

async function letIn(browser: Browser, ticket?: string): Promise<void> {
  const answer = await said<{ key?: string }>(browser, "let-in", { ticket });
  if (answer?.key) browser.storage.setItem(KEPT, answer.key);
}

// Asks whether this browser may press, after using the ticket it was opened
// with. The owner's phone or iPad is let in by the network's key already.
export async function knock(browser = thisBrowser()): Promise<void> {
  const { hash, pathname, search, hostname } = browser.location;
  if (hash.startsWith(TICKET)) {
    browser.replace(`${pathname}${search}`);
    await letIn(browser, hash.slice(TICKET.length));
  }
  const ask = async () =>
    (await said<{ may: boolean }>(browser, "pressing"))?.may ?? null;
  let answer = await ask();
  if (answer === false && !HERE.has(hostname)) {
    await letIn(browser);
    answer = await ask();
  }
  nowMay(answer);
}

// Kobble opens the owner's browser, which is then let in; whether it could.
export async function connectBrowser(
  browser = thisBrowser(),
): Promise<boolean> {
  const answer = await said<{ opened: boolean }>(browser, "open", {});
  return answer?.opened ?? false;
}

// Another tab of this browser was let in: so is this one.
export function followOtherTabs(events: Window = window): void {
  events.addEventListener("storage", (event) => {
    if (event.key === KEPT) void knock();
  });
}
