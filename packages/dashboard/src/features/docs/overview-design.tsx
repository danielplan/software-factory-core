// The design guide at a glance: the sections of its index, the foundations'
// examples as boxes and every other page as a tile with its first example.

import { Link } from "react-router";

import type { DocRow } from "@/api/schemas/docs";
import { CARD } from "@/components/page-bits";
import { addressOf, linkOf, overviewOf, readable } from "@/lib/docs";
import { shortTitle } from "@/lib/docs-tree";
import { cn } from "@/lib/utils";

import { Group } from "./cards";
import { useDocsContext } from "./docs-context";
import { BOARD, Sample } from "./example";
import type { OverviewProps } from "./overview-lists";

type Section = { title: string; pages: DocRow[] };

// The headings of the index that are followed by links to design pages.
function useSections(markdown: string): Section[] {
  const { pages } = useDocsContext();
  const index = overviewOf("design", pages);
  return readable(markdown)
    .split(/^#{2,3} /m)
    .slice(1)
    .flatMap((section) => {
      const title = section.split("\n", 1)[0] ?? "";
      const links = [...section.matchAll(/^- \[[^\]]+\]\(([^)\s]+)\)/gm)];
      const found = links.flatMap((link) => {
        const led = linkOf(index ?? "", link[1] ?? "", pages);
        const page = pages.find(
          (one) => led && "to" in led && addressOf(one.path, pages) === led.to,
        );
        return page?.part === "design" ? [page] : [];
      });
      return found.length > 0 ? [{ title, pages: found }] : [];
    });
}

const isFoundation = (page: DocRow) => /(^|\/)foundations\//.test(page.path);

function Box({ page, wide }: Readonly<{ page: DocRow; wide: boolean }>) {
  const { pages } = useDocsContext();
  return (
    <div
      className={cn(
        CARD,
        "grid min-w-0 content-start gap-3.5 p-4",
        wide && "md:col-span-full",
      )}
    >
      <Link
        to={addressOf(page.path, pages)}
        className="text-[13px] font-medium hover:underline"
      >
        {shortTitle(page)}
      </Link>
      {page.samples.map((code) => (
        <Sample key={code} code={code} />
      ))}
    </div>
  );
}

function Tile({ page }: Readonly<{ page: DocRow }>) {
  const { pages, drawn } = useDocsContext();
  const [first] = page.samples;
  return (
    <article
      className={cn(
        CARD,
        "grid min-w-0 transition-shadow hover:shadow-lift",
        drawn && first && "grid-rows-[196px_auto]",
      )}
    >
      {drawn && first && (
        <Sample
          code={first}
          className={cn(BOARD, "content-center overflow-hidden px-4 py-3")}
        />
      )}
      <Link
        to={addressOf(page.path, pages)}
        className="grid content-start gap-0.5 border-t border-border-soft px-4 py-3"
      >
        <span className="text-[13px] font-medium">{shortTitle(page)}</span>
        <span className="text-xs text-muted-foreground">
          {page.use ?? page.about}
        </span>
      </Link>
    </article>
  );
}

export function Design({ markdown }: OverviewProps) {
  const { ask, drawn } = useDocsContext();
  const sections = useSections(markdown);
  return (
    <div className="grid gap-9">
      {ask?.(null)}
      {sections.map((section) => {
        const boxes = drawn && section.pages.every(isFoundation);
        return (
          <Group key={section.title} title={section.title}>
            <div
              className={cn(
                "grid gap-3",
                boxes ? "md:grid-cols-2" : "sm:grid-cols-2",
              )}
            >
              {section.pages.map((page, at) =>
                boxes ? (
                  <Box key={page.path} page={page} wide={at === 0} />
                ) : (
                  <Tile key={page.path} page={page} />
                ),
              )}
            </div>
          </Group>
        );
      })}
    </div>
  );
}
