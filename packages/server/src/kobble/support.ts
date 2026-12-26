// The support kobold, Sprocket: the one that is always there, at the bottom
// of every page (the dashboard's support bar), for questions about Kobble and
// the project, and the team's guide. The same talk as the other kobolds
// (coach/talk.ts): it reads the project and answers, takes the person to the
// right place, hands work on to the kobold whose job it is, and presses
// the page's buttons for the team once they agree (decision 0073): Kobble's
// own (support-tools.ts) and those the installed extensions' plugs give it
// (support-plug.ts). It never writes a file of the project: what it changes,
// it changes through the same routes the page's buttons call.
// The conversation lives while the factory runs; New conversation starts
// again.

import type { Claude } from "@software-factory/core";

import { extname } from "node:path";

import { FileAnswer, type Route } from "../http.ts";
import { asked, optionalText, text } from "../asked.ts";
import { PICTURE_TYPES } from "../coach/pictures.ts";
import { writingMemory } from "../memory/agents.ts";
import { Refused } from "../refused.ts";
import { SupportPictures } from "./support-pictures.ts";
import { Talk } from "../coach/talk.ts";
import { plugsGuide, type SupportPlug } from "./support-plug.ts";
import type { Press } from "./support-buttons.ts";
import type { SupportTools } from "./support-tools.ts";
import { inLanguage } from "../language.ts";
import { guideFiles, instructionsOf } from "../skill-folder.ts";
import { type Shown, withShown } from "./support-shown.ts";

// It reads the project's files and its git history: what another branch
// holds (a card's run, on the builder's branch), what changed and when. The
// shell is only for reading: the commands that change files, branches or
// the working copy are refused.
const RIGHTS = {
  readOnly: true,
  tools: ["Read", "Grep", "Glob", "Bash"],
  deny: [
    "Read(**/.env*)",
    "Bash(git add:*)",
    "Bash(git am:*)",
    "Bash(git apply:*)",
    "Bash(git branch:*)",
    "Bash(git checkout:*)",
    "Bash(git cherry-pick:*)",
    "Bash(git clean:*)",
    "Bash(git commit:*)",
    "Bash(git fetch:*)",
    "Bash(git merge:*)",
    "Bash(git mv:*)",
    "Bash(git pull:*)",
    "Bash(git push:*)",
    "Bash(git rebase:*)",
    "Bash(git reset:*)",
    "Bash(git restore:*)",
    "Bash(git revert:*)",
    "Bash(git rm:*)",
    "Bash(git stash:*)",
    "Bash(git switch:*)",
    "Bash(git tag:*)",
    "Bash(git worktree:*)",
    "Bash(rm:*)",
    "Bash(mv:*)",
    "Bash(cp:*)",
    "Bash(npm:*)",
    "Bash(sed -i:*)",
  ],
};

export type SupportView = {
  // A message of the person's may carry pictures (support-pictures.ts).
  // The person's words wait, marked, until the kobold takes them in.
  messages: {
    from: "kobold" | "you";
    text: string;
    pictures?: string[];
    waiting?: true;
  }[];
  writing: string | null;
  activity: string | null;
  problem: string | null;
  // Where it took the person last (an address in the page, /explore/X-3),
  // counted, so the page moves there once.
  went: { to: string; n: number } | null;
  // The exploration Sprocket brought into its window, where the person
  // plans it with Doodle (counted, so the window opens on it once).
  joined: { exploration: string; n: number } | null;
};

type SupportOptions = {
  claude: Claude;
  project: string;
  onChange: () => void;
  // The plugs of the extensions installed now.
  plugs: () => SupportPlug[];
  // The pages and extensions there are now (support-places.ts).
  places: () => string;
  // The guides the team's own extensions bring Sprocket.
  guides: () => { title: string; file: string }[];
  // The factory's folder, where pictures put in the chat are kept.
  factory: string;
  // Presses a route of the server's, as the page's button does.
  press: Press;
};

export class SupportTalk {
  private talk: Talk;
  private toolsUrl = "";
  private went: SupportView["went"] = null;
  private joined: SupportView["joined"] = null;
  // What it did this turn that gets a card under its answer.
  private shown: Shown[] = [];
  private readonly options: SupportOptions;
  readonly pictures: SupportPictures;

  constructor(options: SupportOptions) {
    this.options = options;
    this.pictures = new SupportPictures(options.factory);
    this.talk = this.fresh();
  }

  get working(): boolean {
    return this.talk.working;
  }

  view(): SupportView {
    return {
      messages: this.talk.messages.map((m) => ({
        from: m.from === "coach" ? "kobold" : "you",
        text: m.text,
        ...(m.pictures ? { pictures: m.pictures } : {}),
        ...(m.waiting ? { waiting: true as const } : {}),
      })),
      writing: this.talk.writing,
      activity: this.talk.activity,
      problem: this.talk.problem,
      went: this.went,
      joined: this.joined,
    };
  }

  // A question, from the page the person is on, with the pictures it
  // brought (their file names); answered in the background.
  say(text: string, page: string | null, pictures: string[] = []): void {
    const seen = this.pictures.line(pictures);
    const said = this.talk.heard(text, seen, pictures);
    this.options.onChange();
    if (said === null) return;
    const where = page ? `\n\n(They are on the ${page} page.)` : "";
    void this.talk.answer(`${said}${seen}${where}`, undefined, {
      // It only reads, but writes the shared memory.
      ...writingMemory(this.options.project, RIGHTS),
      instructions: inLanguage(this.instructions()),
    });
  }

  // Its files (the sprocket/ folder of the skills, and a project's own in
  // factory/sprocket/, which wins), what is there now, what the installed
  // extensions let it do, and the team's extensions' guides for it.
  private instructions(): string {
    const guides = this.options.guides();
    const list = guides.map((g) => `- ${g.title}: \`${g.file}\``).join("\n");
    const own =
      guides.length === 0
        ? ""
        : `## Your team's own guides\n\nRead the one that fits before you answer about it:\n\n${list}`;
    return [
      instructionsOf(guideFiles(this.options.factory, "sprocket")),
      this.options.places(),
      plugsGuide(this.options.plugs()),
      own,
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  // The person pressed Stop while the kobold answered.
  stop(): void {
    this.talk.stop();
  }

  // Where the server answers its tools, once it listens.
  serveToolsAt(url: string): void {
    this.toolsUrl = url;
    this.talk.serveToolsAt(url);
  }

  // Its tools, for this conversation's Claude Code only.
  tools(): SupportTools {
    return {
      token: this.talk.token,
      plugs: this.options.plugs(),
      go: (to) => {
        this.went = { to, n: (this.went?.n ?? 0) + 1 };
        this.options.onChange();
      },
      join: (exploration) => {
        this.joined = { exploration, n: (this.joined?.n ?? 0) + 1 };
        this.options.onChange();
      },
      press: this.options.press,
      shown: (shown) => {
        this.shown.push(shown);
      },
    };
  }

  // A new conversation; refused while the kobold answers.
  restart(): void {
    if (this.talk.working) return;
    this.talk = this.fresh();
    this.joined = null;
    this.shown = [];
    this.options.onChange();
  }

  private fresh(): Talk {
    const talk = new Talk({
      claude: this.options.claude,
      cwd: this.options.project,
      onChange: this.options.onChange,
    });
    talk.finish = (reply) => {
      const cards = this.shown;
      this.shown = [];
      return withShown(reply, cards);
    };
    if (this.toolsUrl) talk.serveToolsAt(this.toolsUrl);
    return talk;
  }
}

export function supportRoutes(support: SupportTalk): Record<string, Route> {
  return {
    "GET /api/kobble/support": () => support.view(),
    "POST /api/kobble/support": (body) => {
      const pictures = support.pictures.save(body);
      support.say(
        text(body, "text"),
        optionalText(body, "page") ?? null,
        pictures,
      );
      return support.view();
    },
    "GET /api/kobble/support/picture": (_body, url) => {
      const file = support.pictures.file(asked(url, "name", "picture"));
      if (!file) throw new Refused("There is no such picture.");
      return new FileAnswer(file, PICTURE_TYPES[extname(file)] ?? "image/png");
    },
    "POST /api/kobble/support/stop": () => {
      support.stop();
      return support.view();
    },
    "POST /api/kobble/support/new": () => {
      support.restart();
      return support.view();
    },
  };
}
