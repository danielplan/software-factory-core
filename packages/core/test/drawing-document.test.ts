import assert from "node:assert/strict";
import { test } from "node:test";

import {
  frameDocument,
  HTML_DRAWING_WIDTH,
  PICTURE_FIT,
  pictureDocument,
} from "../src/kobble/drawing-document.ts";

// The document a drawing in HTML or SVG is shown in: the board's frame and the
// picture a hand-off makes of the drawing are made by this one function, so
// the picture is the drawing as the team saw it.

test("the product's own tokens are there too, and a value that could break out is left out", () => {
  const doc = frameDocument("<i>x</i>", {
    "--brand": "#0a7",
    "--bad": "red;} body{display:none",
    "--loads": "url(https://a.example/x)",
    "not a name": "1px",
  });
  assert.match(doc, /--brand:#0a7/);
  for (const left of ["--bad", "--loads", "not a name"])
    assert.doesNotMatch(doc, new RegExp(left));
});

test("the frame holds the drawing, the product's look, a policy that loads nothing and the mark for an open spot", () => {
  const html = '<div data-open="Delivery time">Ready at</div>';
  const doc = frameDocument(html);
  assert.ok(doc.includes(`<body>${html}</body>`));
  for (const token of [
    "--bg",
    "--surface",
    "--text",
    "--muted",
    "--accent",
    "--line",
    "--radius",
    "--font",
  ])
    assert.match(doc, new RegExp(`${token}:`));
  assert.match(doc, /Content-Security-Policy" content="default-src 'none'/);
  assert.doesNotMatch(doc, /<script/i);
  assert.match(doc, /\[data-open\]::after\{content:attr\(data-open\)/);
});

test("the frame never scrolls, whatever the drawing holds", () => {
  const doc = frameDocument('<div style="width:1200px">wide</div>');
  assert.match(doc, /html,body\{[^}]*overflow:hidden/);
});

test("the frame shows that a spot can be pressed: a pointer, an accent tint on hover, a check once said", () => {
  const doc = frameDocument('<b data-say="We go with B">B</b>');
  assert.match(doc, /\[data-say\]\{[^}]*cursor:pointer/);
  assert.match(doc, /\[data-say\]:hover\{[^}]*var\(--accent\)/);
  assert.match(doc, /\[data-say\]\[data-said\]::after/);
});

test("the check of a said spot sits beside its label, in the flow, never over it", () => {
  const doc = frameDocument('<b data-say="We go with B">B</b>');
  const check = /\[data-say\]\[data-said\]::after\{([^}]*)\}/.exec(doc)?.[1];
  assert.ok(check, "the check has a rule");
  assert.doesNotMatch(check, /position:\s*absolute/);
  assert.match(check, /margin-left/);
  assert.doesNotMatch(doc, /\[data-said\]::before/);
});

test("a sketch that is not clickable (a way waiting for its pick) shows no pointer, hover or check on its spots", () => {
  const doc = frameDocument('<b data-say="We go with B">B</b>', {}, false);
  assert.doesNotMatch(doc, /\[data-say\]/);
  assert.doesNotMatch(doc, /cursor:pointer/);
  assert.ok(doc.includes('<b data-say="We go with B">B</b>'));
});

test("a drawing's own tokens show in its document, over the board's own", () => {
  const doc = frameDocument("<i>x</i>", {
    "--accent": "#0a7",
    "--ok": "green",
  });
  assert.match(doc, /--accent:#3156d8;[^}]*--accent:#0a7/);
  assert.match(doc, /--ok:green/);
});

test("a drawing is as wide as the board draws it", () => {
  assert.equal(HTML_DRAWING_WIDTH, 480);
});

test("the picture's document fits a wide drawing with one script, and lets no other run", () => {
  const html = "<div>Wide</div><script>alert(1)</script>";
  const doc = pictureDocument(html);
  const nonce = /script-src 'nonce-([0-9a-f-]+)'/.exec(doc)?.[1] ?? "";
  assert.ok(nonce);
  assert.ok(doc.includes(`<script nonce="${nonce}">${PICTURE_FIT}</script>`));
  // The drawing's own script has no nonce, so the policy keeps it from running.
  assert.ok(doc.includes("<script>alert(1)</script>"));
  assert.equal(doc.split(nonce).length - 1, 2);
  // The board's frame runs nothing and loads nothing.
  assert.doesNotMatch(frameDocument(html), /script-src|PICTURE_FIT|nonce/);
});
