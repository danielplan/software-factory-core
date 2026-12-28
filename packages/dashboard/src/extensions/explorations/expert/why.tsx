// Why, in the Expert's own words: Markdown with its links. A ticket opens on
// the Factory, a card moves the board to it, a page of the docs opens in
// Kobble, a web page in a new tab. A small drawing is a Mermaid diagram.

import type { ReactNode } from "react";
import { Link } from "react-router";

import { Markdown } from "@/components/markdown";
import { addressOf } from "@/lib/docs";
import { cardPath } from "@/lib/routes";

import { useShowOnBoard } from "../show-on-board";
import { whyTarget } from "./why-target";

const LINK =
  "font-medium text-blue underline decoration-blue/40 underline-offset-2 hover:decoration-blue";

export function Why({ text }: Readonly<{ text: string }>) {
  return <Markdown text={text} pictures link={WhyLink} />;
}

export function WhyLink({
  href,
  children,
}: Readonly<{ href: string; children: ReactNode }>) {
  const show = useShowOnBoard();
  const to = whyTarget(href);
  switch (to.kind) {
    case "card":
      return (
        <button
          type="button"
          className={LINK}
          onClick={() => {
            show(to.thing);
          }}
        >
          {children}
        </button>
      );
    case "ticket":
      return (
        <Link to={cardPath(to.number)} className={LINK}>
          {children}
        </Link>
      );
    case "doc":
      return (
        <Link to={addressOf(to.path, [])} className={LINK}>
          {children}
        </Link>
      );
    case "web":
      return (
        <a href={to.href} target="_blank" rel="noreferrer" className={LINK}>
          {children}
        </a>
      );
    case "none":
      return <>{children}</>;
  }
}
