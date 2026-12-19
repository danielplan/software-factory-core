import assert from "node:assert/strict";
import { test } from "node:test";

import { frameDocument } from "@software-factory/core";

import { checkNewPieces } from "../src/extensions/explorations/new-pieces.ts";
import { drawnLikeTheProduct } from "../src/extensions/explorations/talk-things.ts";
import { Refused } from "../src/refused.ts";

// A sketch is a collage (card #700): the product's real pieces, and the one
// new thing marked data-new. A new piece fits the real ones: it takes the
// product's tokens and the colours the real pieces next to it use, never a
// style of its own.

const LOOK = { "--brand": "#0a7a5c", "--radius": "8px", "--font": "Inter" };

// The product's own filter chip, as the product renders it, beside a new one.
const REAL_CHIP =
  '<span style="padding:2px 10px;border-radius:999px;background:#e8f1ee;color:var(--brand)">Open</span>';

const sketch = (newPiece: string) =>
  `<div>${REAL_CHIP}${REAL_CHIP}${newPiece}<ul><li>Order #1042</li></ul></div>`;

const chip = (style: string) =>
  `<span data-new="Status filter" style="${style}">Shipped</span>`;

test("a new piece in the product's own tokens fits", () => {
  assert.doesNotThrow(() => {
    checkNewPieces(
      sketch(chip("background:var(--surface);color:var(--brand)")),
      LOOK,
    );
  });
});

test("a new piece may use a colour the real pieces next to it use, however it is written", () => {
  assert.doesNotThrow(() => {
    checkNewPieces(sketch(chip("background:#E8F1EE;color:#0a7a5c")), LOOK);
  });
});

test("a new piece with a colour of its own, or a token the product lacks, is refused with why", () => {
  assert.throws(
    () => {
      checkNewPieces(sketch(chip("background:#ff3399")), LOOK);
    },
    (error: unknown) =>
      error instanceof Refused &&
      /Status filter/.test(error.message) &&
      /#ff3399/.test(error.message) &&
      /real pieces/.test(error.message),
  );
  assert.throws(() => {
    checkNewPieces(sketch(chip("color:rgb(250, 20, 20)")), LOOK);
  }, /rgb\(250,20,20\)/);
  assert.throws(() => {
    checkNewPieces(sketch(chip("color:var(--neon)")), LOOK);
  }, /--neon/);
});

test("the colours of the new piece's own markup count, its children too", () => {
  assert.throws(() => {
    checkNewPieces(
      sketch(
        '<div data-new="Banner"><p>Hello</p><svg><path fill="#123456"/></svg></div>',
      ),
      LOOK,
    );
  }, /#123456/);
  assert.doesNotThrow(() => {
    checkNewPieces(
      sketch(
        '<div data-new="Banner"><p>Hello</p><svg><path fill="var(--brand)"/></svg></div>',
      ),
      LOOK,
    );
  });
});

test("a link to a place in the drawing, a number in the words and an entity are no colour", () => {
  assert.doesNotThrow(() => {
    checkNewPieces(
      sketch(
        '<a data-new="Link" href="#bad" style="color:var(--accent)">Order #123 &#8217;s</a><svg><rect fill="url(#grad)"/></svg>',
      ),
      LOOK,
    );
  });
});

test("the frame's own tokens are always allowed, and a token the drawing declares itself", () => {
  assert.doesNotThrow(() => {
    checkNewPieces(
      sketch(chip("border:1px solid var(--line);color:var(--muted)")),
      {},
    );
  });
  assert.doesNotThrow(() => {
    checkNewPieces(
      `<style>:root{--chip:#abcdef}</style>${sketch(chip("background:var(--chip)"))}`,
      {},
    );
  });
});

test("a sketch with no new piece is not checked", () => {
  assert.doesNotThrow(() => {
    checkNewPieces('<div style="color:#ff3399">Real</div>', LOOK);
  });
});

test("only the marked piece is held to it, not the real pieces around it", () => {
  assert.doesNotThrow(() => {
    checkNewPieces(
      `<div style="background:#ff3399">${chip("color:var(--text)")}</div>`,
      LOOK,
    );
  });
});

test("a marked piece with no end tag is the rest of the drawing, one with a void tag is just itself", () => {
  assert.throws(() => {
    checkNewPieces('<div data-new="A"><b style="color:#fedcba">x', LOOK);
  }, /#fedcba/);
  assert.throws(() => {
    checkNewPieces(
      '<input data-new="Search" style="border-color:#fedcba"><p>x</p>',
      LOOK,
    );
  }, /#fedcba/);
  assert.doesNotThrow(() => {
    checkNewPieces(
      '<input data-new="Search"><p style="color:#fedcba">x</p>',
      LOOK,
    );
  });
});

test("the last gate before a drawing is saved holds a new piece to the product's tokens", () => {
  const act = (html: string) => ({
    act: "drawing" as const,
    title: "Orders",
    drawing: { form: "html" as const, html },
  });
  assert.throws(
    () => drawnLikeTheProduct(act(sketch(chip("background:#ff3399"))), LOOK),
    Refused,
  );
  const made = drawnLikeTheProduct(
    act(sketch(chip("background:var(--brand)"))),
    LOOK,
  );
  assert.ok("drawing" in made && made.drawing?.form === "html");
});

test("the frame marks a new piece quietly: a dotted outline and a small tag with its words, not a fill", () => {
  const doc = frameDocument(sketch(chip("color:var(--brand)")));
  assert.match(doc, /\[data-new\]\{[^}]*outline:1px dotted/);
  assert.match(doc, /\[data-new\]::after\{content:attr\(data-new\)/);
  assert.doesNotMatch(doc, /\[data-new\]\{[^}]*background/);
});

test("the mark of a new piece does not borrow a token, so a product's pale --muted cannot hide it", () => {
  const doc = frameDocument(sketch(chip("color:var(--brand)")), {
    "--muted": "#f5f5f5",
  });
  const mark = /\[data-new\][^{]*\{[^}]*\}/g;
  for (const rule of doc.match(mark) ?? [])
    assert.doesNotMatch(rule, /var\(--(muted|accent)\)/);
});
