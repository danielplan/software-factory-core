// What a card's text may show besides words: a picture, and a diagram in
// Mermaid (a code block that says so). A picture is a link on the web, a
// file a code host on this computer gives (a card's page), or a path under the
// factory's folder (an agreed drawing kept with its exploration), which the
// factory gives; any other source is not shown.

// A file the code host kept on this computer gives (its pages' pictures).
const HOST_FILE = /^\/api\/add-ons\/[a-z-]+\/file\?/;

// Where a picture in the text is shown from, or null when it has no place.
export function cardPictureSrc(src: string): string | null {
  if (src.startsWith("https://") || HOST_FILE.test(src)) return src;
  const inFactory =
    src.startsWith("factory/") && !src.split("/").includes("..");
  return inFactory
    ? `/api/kobble/factory/picture?path=${encodeURIComponent(src)}`
    : null;
}

// The diagram a code block holds, when its language is Mermaid.
export function mermaidOf(
  className: string | undefined,
  code: string,
): string | null {
  return className?.split(" ").includes("language-mermaid")
    ? code.replace(/\n$/, "")
    : null;
}
