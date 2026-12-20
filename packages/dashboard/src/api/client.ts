// Talking to the factory's server: its requests, and the buttons'. Reading
// what a page shows goes through TanStack Query (query.ts); the factory's
// state and its stream of changes are in live.ts.

import { i18n } from "../i18n/messages.ts";
import { inProject } from "./project.ts";

// The kinds of records the server answers with, as their schemas read
// them (schemas/): every type is inferred from its zod schema.
export type {
  AddOnView,
  ShownPart,
  ShownView,
  StagesView,
} from "./schemas/add-ons.ts";
export type {
  Card,
  CoachView,
  Draft,
  IconName,
  IdeaView,
} from "./schemas/coach.ts";
export type { Face, PersonaColor, PersonaHat } from "./schemas/faces.ts";
export type { GroupView } from "./schemas/setting-groups.ts";
export type { Light, PartView } from "./schemas/parts.ts";
export type { KitView, ProductView } from "./schemas/products.ts";
export type { FactoryState, State } from "./schemas/state.ts";
export type { Board, CardView, StageMap, WorkView } from "./schemas/work.ts";
export type {
  InterviewView,
  SignalRow,
  SignalsView,
  SyncView,
} from "./schemas/signals.ts";
export type {
  PersonaPage as KobblePersonaPage,
  PersonaRow,
} from "./schemas/personas.ts";
export type {
  TestDraft,
  TestMoment,
  TestPage,
  TestPersona,
  TestRow,
} from "./schemas/testing.ts";
export type { TestNow } from "./schemas/signals.ts";
export type { ReleasesView } from "./schemas/releases.ts";
export type { Finding, RetrospectivesView } from "./schemas/retrospectives.ts";
export type { FactoryCard, FactoryView } from "./schemas/factory.ts";
export type {
  ExplorationPage,
  ExplorationRow,
  ExplorationsView,
  TestResult,
  VersionRun,
} from "./schemas/explorations.ts";

// A persona's face worked out from who they are.
export { faceFrom } from "../../../core/src/kobble/face.ts";

// The core's version, and where its releases are (for links to its docs).
export { CORE_VERSION, RELEASE_SOURCE } from "../../../core/src/version.ts";
import { compareVersions, CORE_VERSION } from "../../../core/src/version.ts";

// The server answers buttons only from its own page, which says so.
const PAGE_HEADER = "x-software-factory";

// The factory answered, but not with what was asked for; `missing` when
// what was asked for is not there (an exploration or a persona that is gone).
export class RequestProblem extends Error {
  readonly missing: boolean;
  constructor(message: string, missing = false) {
    super(message);
    this.missing = missing;
  }
}

async function answerOf<T>(response: Response): Promise<T> {
  const body = (await response.json().catch(() => ({}))) as unknown;
  if (!response.ok) {
    const error = (body as { error?: unknown }).error;
    throw new RequestProblem(
      typeof error === "string" ? error : i18n.t("shell.noAnswer"),
      response.status === 404,
    );
  }
  return body as T;
}

export async function get<T>(path: string): Promise<T> {
  return (await getWithCore(path)).body as T;
}

// The server says with every answer which Kobble it runs (http.ts); an
// older one never said it.
const CORE_HEADER = "x-kobble-core";

// An answer, and the Kobble of the server that gave it (null: an older
// one, which did not say).
export async function getWithCore(
  path: string,
): Promise<{ body: unknown; core: string | null }> {
  const history = path.split("?")[0] === "/api/kobble/factory/history";
  const response = await fetch(
    inProject(path),
    history ? { headers: { [PAGE_HEADER]: "1" } } : undefined,
  );
  return {
    body: await answerOf<unknown>(response),
    core: response.headers.get(CORE_HEADER),
  };
}

// What the page says when it cannot read an answer. Most often the page
// and the factory are on different Kobbles: an update installed a new one
// and the factory still runs the old one from memory (or the page is
// still the old one), so it says which to start again.
export function unreadable(
  serverCore: string | null,
  pageCore: string = CORE_VERSION,
): string {
  if (serverCore === pageCore) return i18n.t("shell.unexpected");
  if (serverCore === null)
    return i18n.t("shell.olderFactory", { page: pageCore });
  return compareVersions(serverCore, pageCore) < 0
    ? i18n.t("shell.olderFactoryNamed", {
        page: pageCore,
        factory: serverCore,
      })
    : i18n.t("shell.olderPage", { page: pageCore, factory: serverCore });
}

export async function post<T>(path: string, body: unknown = {}): Promise<T> {
  return answerOf<T>(
    await fetch(inProject(path), {
      method: "POST",
      headers: { "content-type": "application/json", [PAGE_HEADER]: "1" },
      body: JSON.stringify(body),
    }),
  );
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
