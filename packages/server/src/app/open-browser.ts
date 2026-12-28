// Opens an address in the owner's default browser.

import { spawn } from "node:child_process";

const OPENER: Partial<Record<NodeJS.Platform, string>> = {
  darwin: "open",
  win32: "explorer",
};

// Long enough for a missing browser to be said; an opener that stays is the
// browser itself.
const WAIT_MS = 3000;

// Whether it opened, as far as the computer says. Without a screen (a server)
// it is not tried: a text browser would open where nobody sees it.
export function openInBrowser(
  url: string,
  env: NodeJS.ProcessEnv = process.env,
): Promise<boolean> {
  const { platform } = process;
  const command = OPENER[platform] ?? "xdg-open";
  if (command === "xdg-open" && !env.DISPLAY && !env.WAYLAND_DISPLAY)
    return Promise.resolve(false);
  return new Promise((resolve) => {
    const opener = spawn(command, [url], { stdio: "ignore", detached: true });
    const waited = setTimeout(() => {
      resolve(true);
    }, WAIT_MS);
    const said = (opened: boolean) => {
      clearTimeout(waited);
      resolve(opened);
    };
    opener.once("error", () => {
      said(false);
    });
    // Windows' explorer ends with 1 also when it opened.
    opener.once("exit", (code) => {
      said(code === 0 || platform === "win32");
    });
    opener.unref();
  });
}
