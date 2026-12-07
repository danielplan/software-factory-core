// A link as a shared one looks: a preview picture across the top, the page's
// title in bold, below it the site's small icon and name. A page that shares
// no preview picture (or has not yet, or could not be read) shows the
// simple card: the site's icon, the address and the title. A click opens it
// in a new tab. A page that lets itself be shown in a frame is shown live
// on the card; one that does not (most big sites) shows the photo the
// server took of it, once there is one, and says so: the site will not be
// shown inside another page. Both have an Open the page button.

import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

import type { Thing } from "../nodes";
import { hueOf, shownOf } from "./address";

type LinkThing = Extract<Thing, { kind: "link" }>;
type Shown = Readonly<{
  item: LinkThing;
  // The address of a picture the server keeps for the exploration.
  picture: (file: string) => string;
}>;

// The site's small icon: the one its page shares, or its first letter on a
// colour of its own.
function SiteIcon({ item, size, picture }: Shown & { size: number }) {
  if (item.icon)
    return (
      <img
        src={picture(item.icon)}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="flex-none rounded-[5px] object-contain"
      />
    );
  const hue = hueOf(item.site);
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        fontSize: size * 0.62,
        background: `linear-gradient(135deg, hsl(${String(hue)} 65% 55%), hsl(${String((hue + 45) % 360)} 65% 42%))`,
      }}
      className="grid flex-none place-items-center rounded-[5px] leading-none font-semibold text-white"
    >
      {item.site.charAt(0).toUpperCase()}
    </span>
  );
}

// The page's title, and below it the site's small icon and name.
function TitleAndSite({ item, picture }: Shown) {
  return (
    <>
      <span className="line-clamp-2 text-[13.5px] leading-snug font-semibold break-words">
        {item.title}
      </span>
      <span className="flex min-w-0 items-center gap-1.5 text-[11.5px] text-muted-foreground">
        <SiteIcon item={item} size={14} picture={picture} />
        <span className="truncate">{item.site}</span>
      </span>
    </>
  );
}

// The page itself, live in a frame, when it lets itself be shown there:
// scrolling it does not move the board, and it cannot reach the factory.
function LivePage({ item }: Readonly<{ item: LinkThing }>) {
  const t = useTranslation().t;
  return (
    <iframe
      src={item.url}
      title={t("explore.board.mine.pageLive", { site: item.site })}
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
      referrerPolicy="no-referrer"
      loading="lazy"
      className="nodrag nowheel block h-[360px] w-full border-0 bg-white"
    />
  );
}

// The photo of the page; a click opens the real one.
function PagePhoto({ item, picture, page }: Shown & { page: string }) {
  const t = useTranslation().t;
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noreferrer noopener"
      draggable={false}
      title={t("explore.board.mine.linkOpens", { site: item.site })}
      className="block"
    >
      <img
        src={picture(page)}
        alt={t("explore.board.mine.pagePhoto", { site: item.site })}
        draggable={false}
        className="block aspect-[16/10] w-full bg-ground object-cover object-top"
      />
    </a>
  );
}

// The page live in a frame, else its photo; its title and site, and a
// clear way to open it.
function PageCard({ item, picture }: Shown) {
  const t = useTranslation().t;
  return (
    <div className="overflow-hidden rounded-xl bg-card shadow-[0_0_0_1px_var(--line-soft)]">
      {item.framed ? (
        <LivePage item={item} />
      ) : (
        item.page && (
          <PagePhoto item={item} picture={picture} page={item.page} />
        )
      )}
      <span className="grid gap-1.5 p-2.5">
        <TitleAndSite item={item} picture={picture} />
        {item.framed === false && (
          <span className="text-[11.5px] leading-snug text-muted-foreground">
            {t("explore.board.mine.pageRefusesFrame", { site: item.site })}
          </span>
        )}
        <Button
          asChild
          size="xs"
          variant="blue"
          className="nodrag justify-self-start"
        >
          <a href={item.url} target="_blank" rel="noreferrer noopener">
            <ExternalLink aria-hidden />
            {t("explore.board.mine.openPage")}
          </a>
        </Button>
      </span>
    </div>
  );
}

export function LinkBody({ item, picture }: Shown) {
  const t = useTranslation().t;
  if (item.framed || item.page)
    return <PageCard item={item} picture={picture} />;
  const opens = t("explore.board.mine.linkOpens", { site: item.site });
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noreferrer noopener"
      draggable={false}
      title={opens}
      aria-label={`${item.title}. ${opens}`}
      className="block overflow-hidden rounded-xl bg-card shadow-[0_0_0_1px_var(--line-soft)] transition-shadow hover:shadow-[0_0_0_1.5px_var(--blue)]"
    >
      {item.preview ? (
        <>
          <img
            src={picture(item.preview)}
            alt=""
            draggable={false}
            className="block aspect-[1.91/1] w-full bg-ground object-cover"
          />
          <span className="grid gap-1 p-2.5">
            <TitleAndSite item={item} picture={picture} />
          </span>
        </>
      ) : (
        <span className="flex min-w-0 items-center gap-2.5 p-2.5">
          <SiteIcon item={item} size={28} picture={picture} />
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="line-clamp-2 text-[13px] leading-snug font-semibold break-words">
              {item.title}
            </span>
            <span className="truncate text-[11.5px] text-muted-foreground">
              {shownOf(item.url)}
            </span>
          </span>
        </span>
      )}
    </a>
  );
}
