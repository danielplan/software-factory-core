import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

import { sketchPictureDocument } from "@software-factory/core";

import { sketchWindow } from "../src/extensions/explorations/drawing-pictures.ts";
import { playwrightPhotograph } from "../src/kobble/usage-pictures.ts";
import { browserOr } from "./sketch-browser.ts";

// A sketch whose script draws a red block of 600 pixels: nothing without it.
const SKETCH = `<div data-made="here"></div><script>const d=document.querySelector("[data-made]");d.style.cssText="height:600px;background:#f00"</script>`;

test("the picture of a sketch that is run holds all of it, and no empty window under it", async (t) => {
  const browser = await browserOr(t);
  if (!browser) return;
  const folder = mkdtempSync(join(tmpdir(), "sketch-picture-"));
  try {
    const file = join(folder, "sketch.html");
    const shot = join(folder, "sketch.png");
    const notes = { new: "New: {label}", open: "? {label}", hidden: false };
    writeFileSync(
      file,
      sketchPictureDocument(SKETCH, {}, { state: null, notes }),
    );
    await playwrightPhotograph(
      pathToFileURL(file).href,
      shot,
      sketchWindow,
      true,
    );
    const page = await browser.newPage();
    const seen = await page.evaluate(
      async (data) => {
        const image = new Image();
        image.src = data;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const paint = canvas.getContext("2d");
        paint?.drawImage(image, 0, 0);
        return {
          height: image.height,
          low: [...(paint?.getImageData(200, 550, 1, 1).data ?? [])],
        };
      },
      `data:image/png;base64,${readFileSync(shot).toString("base64")}`,
    );
    assert.deepEqual(seen.low, [255, 0, 0, 255], "drawn down to its end");
    assert.ok(seen.height >= 600 && seen.height < 700, String(seen.height));
  } finally {
    rmSync(folder, { recursive: true, force: true });
    await browser.close();
  }
});
