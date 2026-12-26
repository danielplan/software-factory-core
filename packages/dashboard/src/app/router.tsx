// The pages by address, with React Router on the browser's own history
// (/explore/X-1): the core's pages, the pages of the installed extensions
// and of the team's own. An address no page has, or the page of an
// extension that is removed, shows the no-page screen; an old address with a
// # is not forwarded and opens Home.

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useParams,
} from "react-router";

import type { FactoryState, State } from "@/api/client";
import { NoPage } from "@/components/layout/no-page";
import { ProblemBox } from "@/components/layout/problem-box";
import { TeamPage } from "@/components/screen-view";
import { ConnectPage } from "@/features/connect/connect-page";
import { trackersOf } from "@/features/connect/trackers";
import { HomePage } from "@/features/home/home-page";
import { MarketPage } from "@/features/marketplace/market-page";
import { GuidedSetup } from "@/features/setup/guided-setup";
import { SystemPage } from "@/features/system/system-page";
import type { ExtensionPage } from "@/lib/page-module";
import {
  MOVED_ADDRESSES,
  movedTo,
  noPageWhy,
  pagePath,
  placeOf,
  placeShown,
} from "@/lib/routes";
import { screenOf } from "@/lib/screens";

import { blocksOf, pagesOf, sectionsOf } from "./extensions";
import { SettingsPage } from "./settings-page";
import { UsageNotice } from "./usage-notice";
import { FactoryShell } from "./factory-shell";

// The dashboard: before there is a company, only the setup page; once there
// is a factory, its pages.
export function Dashboard({ state }: Readonly<{ state: State }>) {
  // Setting up sits in the same frame as the factory's pages, its steps
  // in the sidebar: the pages come once there is a factory.
  if (state.mode === "setup") return <GuidedSetup state={state} />;
  return <FactoryDashboard state={state} />;
}

function FactoryDashboard({ state }: Readonly<{ state: FactoryState }>) {
  const pages = pagesOf(state);
  const home = <HomePage state={state} featureBlocks={blocksOf(state)} />;
  const connect = <ConnectPage trackers={trackersOf(state.addOns)} />;
  // Just set up, connecting where work is tracked comes first.
  if (state.onboarding)
    return (
      <Frame state={state} pages={pages} onboarding>
        {connect}
      </Frame>
    );
  return (
    <Routes>
      <Route element={<Frame state={state} pages={pages} />}>
        <Route index element={home} />
        <Route path="home" element={home} />
        <Route path="system" element={<SystemPage state={state} />} />
        <Route
          path="marketplace/*"
          element={
            <WithOpen
              show={(open) => <MarketPage state={state} open={open} />}
            />
          }
        />
        <Route
          path="settings/*"
          element={
            <WithOpen
              show={(open) => <SettingsPage state={state} open={open} />}
            />
          }
        />
        <Route path="connect/*" element={connect} />
        <Route path="team/:id" element={<TeamPageOf state={state} />} />
        {pages.map((page) => (
          <Route
            key={page.id}
            path={`${pagePath(page.id)}/*`}
            element={
              <WithOpen
                show={(open) => (
                  <page.Page
                    state={state}
                    open={open}
                    sections={sectionsOf(state, page.id)}
                  />
                )}
              />
            }
          />
        ))}
        {MOVED_ADDRESSES.map((old) => (
          <Route key={old} path={`${old}/*`} element={<Moved />} />
        ))}
        {/* No page here: the frame shows the no-page screen. */}
        <Route path="*" element={null} />
      </Route>
    </Routes>
  );
}

// An old address turns into the new one, keeping what follows it.
function Moved() {
  const { pathname, search, hash } = useLocation();
  const to = movedTo(pathname) ?? "/";
  return <Navigate replace to={{ pathname: to, search, hash }} />;
}

// The frame around the page: the sidebar lit at the page shown, a line when
// the factory's files do not fit, and the page.
function Frame({
  state,
  pages,
  onboarding = false,
  children,
}: Readonly<{
  state: FactoryState;
  pages: ExtensionPage[];
  onboarding?: boolean;
  children?: ReactNode;
}>) {
  const { pathname } = useLocation();
  const place = onboarding
    ? { page: "connect" as const, open: null }
    : placeShown(placeOf(pathname), pages, state.addOns);
  // Without a page the sidebar keeps to Home, and the screen says so.
  const shown = place ?? { page: "home" as const, open: null };
  const extension = pages.find((one) => one.id === shown.page);
  const fill = place ? (extension?.fills?.(shown.open) ?? false) : false;
  return (
    <FactoryShell
      state={state}
      pages={pages}
      current={shown.page === "connect" ? "settings" : shown.page}
      open={shown.open}
      fill={fill}
    >
      {/* A page that fills the window (a board) has no room for a line. */}
      {!fill && <UsageNotice />}
      <Notices state={state} />
      {place ? (
        (children ?? <Outlet />)
      ) : (
        <NoPage why={noPageWhy(pathname, pages)} />
      )}
    </FactoryShell>
  );
}

// What the factory's files say is wrong (red) or ignored (amber).
function Notices({ state }: Readonly<{ state: FactoryState }>) {
  const t = useTranslation().t;
  const count = state.unknownSettings.length;
  return (
    <>
      {state.problems.length > 0 && (
        <ProblemBox
          title={t("shell.misfit")}
          text={state.problems.join("; ")}
        />
      )}
      {count > 0 && (
        <ProblemBox
          warning
          title={t("shell.unknownSettings.title", { count })}
          text={t("shell.unknownSettings.text", {
            count,
            names: state.unknownSettings
              .map((name) => `\`${name}\``)
              .join(", "),
          })}
        />
      )}
    </>
  );
}

// A page with what is open in it: the rest of the address after the page
// (/personas/mia/tests: "mia/tests"), or nothing.
function WithOpen({
  show,
}: Readonly<{ show: (open: string | null) => ReactNode }>) {
  const rest = useParams()["*"];
  return show(rest || null);
}

// A page one of the team's own extensions brings; the no-page screen when
// that extension is not installed (the frame shows it first).
function TeamPageOf({ state }: Readonly<{ state: FactoryState }>) {
  const { id = "" } = useParams();
  const found = screenOf(state.addOns, "pages", id, true);
  return found ? (
    <TeamPage view={found.view} by={found.addOn.name} />
  ) : (
    <NoPage why="extension" />
  );
}
