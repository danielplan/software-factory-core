// The usage log's pictures: when a prototype is opened, a picture of it as
// it runs, at a computer's and a phone's width, kept with the exploration
// in the log's folder. Taken with Playwright (the computer's
// Chrome, else Playwright's browser); when it cannot
// (no browser installed, the prototype did not start), nothing is kept and
// nobody is stopped.

import { mkdirSync } from "node:fs";
import { join } from "node:path";

import type { UsageEvent, UsageLog } from "./usage-log.ts";

const SIZES = [
  { name: "computer", size: "1440,900" },
  { name: "phone", size: "390,844" },
];

// `full`: the whole page, however tall or short, not only the first screen.
export type Photograph = (
  url: string,
  file: string,
  size: string,
  full?: boolean,
) => Promise<void>;

// How long a page has to load, then to settle before its picture.
const LOAD_MS = 60_000;
const SETTLE_MS = 3000;

// The page's content: as wide as it scrolls, as tall as its body.
const PAGE_AREA = `({x:0,y:0,width:document.documentElement.scrollWidth,
height:Math.ceil(document.body.getBoundingClientRect().bottom)})`;

// With the computer's Chrome first (no browser to download), else with
// Playwright's own browser when it is installed. The page is held still
// (reduced motion asked for, CSS animations and transitions off), so a page
// that moves looks the same every time and nobody changes it for a picture.
export const playwrightPhotograph: Photograph = async (
  url,
  file,
  size,
  full = false,
) => {
  // Loaded when the first picture is taken, not with the server.
  const { chromium } = await import("playwright-core");
  const [width = 0, height = 0] = size.split(",").map(Number);
  const take = async (channel?: "chrome") => {
    const browser = await chromium.launch(channel ? { channel } : {});
    try {
      const page = await browser.newPage({
        viewport: { width, height },
        reducedMotion: "reduce",
      });
      await page.goto(url, { timeout: LOAD_MS });
      await page.waitForTimeout(SETTLE_MS);
      await page.screenshot({
        path: file,
        fullPage: full,
        // In a window taller than the page, no empty space under it.
        ...(full && height > 1 && { clip: await page.evaluate(PAGE_AREA) }),
        animations: "disabled",
      });
    } finally {
      await browser.close();
    }
  };
  try {
    await take("chrome");
  } catch {
    await take();
  }
};

export async function pictureOfPrototype(options: {
  usage: UsageLog;
  exploration: string;
  key: string;
  address: () => Promise<string>;
  photograph?: Photograph;
  now?: Date;
  // What the log says was opened; the prototype itself when not said.
  opened?: UsageEvent;
}): Promise<void> {
  const { usage, exploration, key } = options;
  const take = options.photograph ?? playwrightPhotograph;
  try {
    const url = await options.address();
    const folder = join(usage.folder, "prototypes", exploration);
    mkdirSync(folder, { recursive: true });
    const at = (options.now ?? new Date()).toISOString().replace(/[:.]/g, "-");
    const pictures = SIZES.map(({ name, size }) => ({
      size,
      file: `${key}-${at}-${name}.png`,
    }));
    // Said as it was opened, before the pictures take their time.
    const opened = options.opened ?? { event: "prototype-opened", key };
    usage.write(exploration, [
      { ...opened, url, pictures: pictures.map((one) => one.file) },
    ]);
    for (const { file, size } of pictures)
      await take(url, join(folder, file), size);
  } catch {
    // The log must never stop anyone's work.
  }
}
