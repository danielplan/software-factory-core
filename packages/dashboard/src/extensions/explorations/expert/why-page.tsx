// The page behind Why?: the Expert writes it as the HTML of a card. It is
// drawn here as the page's own elements, not in the card's sandboxed frame,
// which cannot open a link to a card, a ticket or a doc. Only the elements
// and classes below are taken over, never a script, a style or an attribute
// of its own, and nothing is ever set as raw HTML.

import { createElement, Fragment, type ReactElement } from "react";

import { WhyLink } from "./why";
import "./why-page.css";

const ELEMENTS = new Set([
  "p",
  "div",
  "span",
  "b",
  "strong",
  "em",
  "i",
  "ul",
  "ol",
  "li",
  "h3",
  "h4",
  "br",
  "table",
  "tbody",
  "thead",
  "tr",
  "th",
  "td",
  "code",
  "small",
]);
const CLASSES = new Set([
  "flow",
  "side",
  "box",
  "stack",
  "muted",
  "good",
  "bad",
  "new",
  "plus",
  "minus",
]);
// What is left out with everything in it.
const DROPPED = new Set(["script", "style", "template", "iframe", "svg"]);

export function WhyPage({ html }: Readonly<{ html: string }>) {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  return <div className="why-page">{childrenOf(body)}</div>;
}

const childrenOf = (node: Node): ReactElement[] =>
  Array.from(node.childNodes, (child, at) => drawn(child, at));

function drawn(node: Node, key: number): ReactElement {
  const element = node instanceof Element ? node : null;
  const tag = element?.tagName.toLowerCase() ?? "";
  if (!element || DROPPED.has(tag))
    return (
      <Fragment key={key}>
        {node.nodeType === Node.TEXT_NODE ? node.textContent : null}
      </Fragment>
    );
  if (tag === "br") return <br key={key} />;
  if (tag === "a")
    return (
      <WhyLink key={key} href={element.getAttribute("href") ?? ""}>
        {childrenOf(element)}
      </WhyLink>
    );
  const className = [...element.classList]
    .filter((one) => CLASSES.has(one))
    .join(" ");
  return createElement(
    ELEMENTS.has(tag) ? tag : "span",
    { key, ...(className ? { className } : {}) },
    ...childrenOf(element),
  );
}
