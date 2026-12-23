import type { ReactNode } from "react";
import type { Components } from "react-markdown";
import Shown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link } from "react-router";

import { CardPicture, diagramIn } from "./markdown-pictures";

// Text written in Markdown (a card on the board, its plan, what the factory
// and the owner said): paragraphs, headings, bold, lists, links, code and
// small tables, styled to sit in a panel. Links open in a new tab, but one
// to a page of Kobble (/settings) is a router link; pictures
// and raw HTML are not shown, but with `pictures` (a card's text) a picture
// is, and a code block in Mermaid is drawn as the diagram it describes.
// `inline` keeps it in the line it sits in (a
// row, a chip, a clamped preview): paragraphs, headings, list items and a
// table's cells become words with a space after them.
export function Markdown({
  text,
  inline = false,
  pictures = false,
}: Readonly<{ text: string; inline?: boolean; pictures?: boolean }>) {
  const parts = pictures ? WITH_PICTURES : PARTS;
  const shown = (
    <Shown
      remarkPlugins={[remarkGfm]}
      components={inline ? INLINE : parts}
      disallowedElements={pictures && !inline ? [] : ["img"]}
      unwrapDisallowed
    >
      {text}
    </Shown>
  );
  if (inline) return <span>{shown}</span>;
  return <div className="grid grid-cols-1 gap-2">{shown}</div>;
}

const LINK =
  "font-medium text-primary underline underline-offset-2 transition-colors hover:text-primary/80";

function Code({ children }: Readonly<{ children?: ReactNode }>) {
  return (
    <pre className="overflow-x-auto rounded-lg bg-surface-2 p-3 text-[0.92em] [&_code]:bg-transparent [&_code]:p-0">
      {children}
    </pre>
  );
}

const PARTS: Components = {
  strong: ({ children }) => (
    <strong className="font-semibold">{children}</strong>
  ),
  a: ({ children, href }) =>
    href?.startsWith("/") && !href.startsWith("//") ? (
      <Link to={href} className={LINK}>
        {children}
      </Link>
    ) : (
      <a href={href} target="_blank" rel="noreferrer" className={LINK}>
        {children}
      </a>
    ),
  ul: ({ children }) => (
    <ul className="grid list-disc gap-1 pl-5 marker:text-muted-foreground">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="grid list-decimal gap-1 pl-5 marker:text-muted-foreground">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-0.5">{children}</li>,
  h1: ({ children }) => (
    <p className="pt-1 text-[15px] font-semibold">{children}</p>
  ),
  h2: ({ children }) => (
    <p className="pt-1 text-[14.5px] font-semibold">{children}</p>
  ),
  h3: ({ children }) => <p className="font-semibold">{children}</p>,
  code: ({ children }) => (
    <code className="rounded bg-surface-2 px-1 py-0.5 text-[0.92em]">
      {children}
    </code>
  ),
  pre: Code,
  blockquote: ({ children }) => (
    <blockquote className="rounded-lg bg-surface-2 px-3 py-2 text-muted-foreground">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="border-border" />,
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-[0.92em]">
        {children}
      </table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-border px-2 py-1 font-semibold">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-border/60 px-2 py-1">{children}</td>
  ),
};

// A card's text: its pictures, and a diagram in place of its code.
const WITH_PICTURES: Components = {
  ...PARTS,
  img: ({ src, alt }) => <CardPicture src={src} alt={alt} />,
  pre: ({ children }) => diagramIn(children) ?? <Code>{children}</Code>,
};

// In one line: blocks become words with a space after them.
const asWords = ({ children }: { children?: ReactNode }) => <>{children} </>;

const through = ({ children }: { children?: ReactNode }) => <>{children}</>;

const INLINE: Components = {
  strong: PARTS.strong,
  a: PARTS.a,
  code: PARTS.code,
  p: asWords,
  h1: asWords,
  h2: asWords,
  h3: asWords,
  li: asWords,
  // A table is its cells as words, header first, like a list's items.
  table: through,
  thead: through,
  tbody: through,
  tr: through,
  th: asWords,
  td: asWords,
  ul: through,
  ol: through,
  pre: through,
  blockquote: through,
};
