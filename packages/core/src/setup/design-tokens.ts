// The CSS variables a style file sets on :root (the light ones, not those in
// a media query), read from its text. A few lines of reading, as no CSS
// parser is among the core's packages and only these declarations are wanted.

// The variables, by name, of the `:root { … }` blocks at the top of a file.
export function rootVariables(css: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const block of topLevelBlocks(withoutComments(css)))
    if (block.selector === ":root")
      for (const declaration of block.inside.split(";"))
        addVariable(tokens, declaration);
  return tokens;
}

// `--name: value`, when the declaration is a variable.
function addVariable(tokens: Record<string, string>, text: string): void {
  const colon = text.indexOf(":");
  const name = text.slice(0, colon).trim();
  const value = text.slice(colon + 1).trim();
  if (colon > 0 && name.startsWith("--") && value) tokens[name] = value;
}

function withoutComments(css: string): string {
  let text = "";
  let from = 0;
  for (
    let open = css.indexOf("/*");
    open >= 0;
    open = css.indexOf("/*", from)
  ) {
    text += css.slice(from, open);
    const close = css.indexOf("*/", open + 2);
    from = close < 0 ? css.length : close + 2;
  }
  return text + css.slice(from);
}

// Each block at the top of a file: what stands before its `{` (after any
// statement ended by `;`, such as an @import) and what is inside.
function topLevelBlocks(css: string): { selector: string; inside: string }[] {
  const blocks: { selector: string; inside: string }[] = [];
  let from = 0;
  for (let open = css.indexOf("{"); open >= 0; open = css.indexOf("{", from)) {
    const close = closing(css, open);
    const selector = css.slice(from, open).split(";").at(-1) ?? "";
    blocks.push({
      selector: selector.trim(),
      inside: css.slice(open + 1, close),
    });
    from = close + 1;
  }
  return blocks;
}

// Where the block opened at `open` closes (the end when it never does).
function closing(css: string, open: number): number {
  let level = 0;
  for (let at = open; at < css.length; at++) {
    if (css[at] === "{") level++;
    if (css[at] === "}" && --level === 0) return at;
  }
  return css.length;
}
