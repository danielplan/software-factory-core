// A card's content as the HTML its frame shows: HTML as it is, Markdown as
// the words it says.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Shown from "react-markdown";
import remarkGfm from "remark-gfm";

export function cardHtml(version: {
  content: string;
  format: "html" | "md";
}): string {
  if (version.format === "html") return version.content;
  return renderToStaticMarkup(
    createElement(Shown, { remarkPlugins: [remarkGfm] }, version.content),
  );
}
