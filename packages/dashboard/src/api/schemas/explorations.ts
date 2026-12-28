// What the Explorations pages read: the list (GET /api/kobble/explorations)
// and one exploration with its board, prototypes, tests and conversation
// (GET /api/kobble/exploration?id=).

import { z } from "zod";

import {
  PERSONA_COLORS,
  PERSONA_HATS,
} from "../../../../core/src/kobble/face.ts";
import { DOING_KINDS } from "../../../../core/src/kobble/doing.ts";
import { askSchema } from "../../../../core/src/kobble/ask.ts";
import { expertNoteSchema } from "../../../../core/src/kobble/expert-findings.ts";
import { memoryNoteSchema } from "../../../../core/src/kobble/memory-note.ts";
import {
  expertChangedSchema,
  expertPointSchema,
  expertQuestionSchema,
  expertReplySchema,
  sendingSchema,
  wrapSchema,
  tinkerJobSchema,
} from "../../../../core/src/kobble/conversation.ts";
import { TEST_STATUSES } from "../../../../core/src/kobble/persona-tests.ts";
import {
  boardSchema,
  explorationSchema,
  thingSchema,
} from "../../../../core/src/kobble/schemas.ts";
import { planCardSchema } from "../../../../core/src/kobble/plan.ts";
import { houseRuleSchema } from "../../../../core/src/kobble/expert-records.ts";
import type {
  ExplorationPage as ServedPage,
  ExplorationRow as ServedRow,
  ExplorationsView as Served,
  TestResult as ServedTest,
} from "../../../../server/src/extensions/explorations/views.ts";
import type { TalkView as ServedTalk } from "../../../../server/src/extensions/explorations/talk-view.ts";
import type { VersionRun as ServedRun } from "../../../../server/src/prototypes/mode.ts";

const faceSchema = z.object({
  hat: z.enum(PERSONA_HATS),
  color: z.enum(PERSONA_COLORS),
});

const personaTagSchema = z.object({
  id: z.string(),
  name: z.string(),
  face: faceSchema,
});

// The kinds of things on a board: every kind the board keeps (core's
// thingSchema), so a new kind there (a link, a sketch) never makes the list
// unreadable.
const thingKindSchema = z.enum(
  thingSchema.options.map((one) => one.shape.kind.value),
);

const explorationRowSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: explorationSchema.shape.status,
  idea: z.string(),
  work: z.number().nullable(),
  personas: z.array(personaTagSchema),
  signals: z.number(),
  things: z.array(
    z.object({
      id: z.string(),
      kind: thingKindSchema,
      agreed: z.boolean(),
      label: z.string(),
    }),
  ),
  links: z.array(z.object({ from: z.string(), to: z.string() })),
  // The live picture of its prototype, when one was taken.
  picture: z
    .object({ name: z.string(), at: z.string() })
    .nullable()
    .default(null),
  line: z.string().nullable(),
  busy: z.string().nullable(),
  making: z
    .object({
      version: z.string(),
      doing: z.enum(DOING_KINDS).nullable(),
      since: z.string().nullable(),
    })
    .nullable(),
  planned: z.boolean(),
  // Missing from a factory that is not restarted yet.
  handOff: z
    .object({ parts: z.number(), running: z.boolean() })
    .nullable()
    .default(null),
}) satisfies z.ZodType<ServedRow>;

export const explorationsViewSchema = z.object({
  exploring: z.array(explorationRowSchema),
  done: z.array(explorationRowSchema),
}) satisfies z.ZodType<Served>;

// A prototype's last persona test, in short.
const testResultSchema = z.object({
  id: z.string(),
  status: z.enum(TEST_STATUSES),
  steps: z.number(),
  asExpected: z.number(),
  persona: z.string(),
}) satisfies z.ZodType<ServedTest>;

// Where a phone on the network opens a prototype, and its QR code.
const phoneSchema = z.object({
  url: z.string(),
  qr: z.object({ size: z.number(), path: z.string() }),
});

// A prototype's version as prototype mode knows it now.
const versionRunSchema = z.object({
  idea: z.string(),
  version: z.string(),
  state: z.enum(["stopped", "starting", "running", "failed"]),
  making: z.boolean(),
  url: z.string().nullable(),
  phone: phoneSchema.nullable(),
  phones: z.record(z.string(), phoneSchema).optional(),
  // The phones that follow the board now, and the variant they show.
  phoneLink: z
    .object({ shows: z.string().nullable(), phones: z.array(z.string()) })
    .optional(),
  // The situation it runs in, when its project names situations.
  situation: z.string().optional(),
  mocks: z
    .object({
      whole: z.boolean(),
      list: z.array(
        z.object({
          name: z.string(),
          kind: z.enum(["read", "write", "outside"]),
          notYet: z.string().optional(),
        }),
      ),
    })
    .optional(),
  said: z
    .object({ doing: z.string().optional(), done: z.string().optional() })
    .optional(),
  // The situation its data is being made for, while it starts again for a
  // switch, and the ones its own copy of the code knows.
  switching: z.string().optional(),
  knows: z.array(z.string()).optional(),
  activity: z.string().nullable(),
  doing: z.enum(DOING_KINDS).nullable(),
  since: z.string().nullable(),
  steps: z.array(z.string()),
  problem: z.string().nullable(),
  output: z.array(z.string()),
  startProblem: z.string().nullable(),
  start: z
    .object({
      step: z.enum(["copy", "setup", "command"]),
      line: z.string().nullable(),
      since: z.string(),
    })
    .nullable(),
}) satisfies z.ZodType<ServedRun>;

// A message of the exploration's group chat: the team's, Doodle's,
// Doodle's, which carries its job, or the Expert's, which carries its
// point (or the point it answers), its question before the drawing, or the
// line that it changed things on the board; Doodle's may carry a quick question.
const saidSchema = z.object({
  from: z.enum(["kobold", "you", "tinker", "expert"]),
  text: z.string(),
  job: tinkerJobSchema.optional(),
  point: expertPointSchema.optional(),
  reply: expertReplySchema.optional(),
  question: expertQuestionSchema.optional(),
  sending: sendingSchema.optional(),
  changed: expertChangedSchema.optional(),
  ask: askSchema.optional(),
  wrap: wrapSchema.optional(),
  memory: z.array(memoryNoteSchema).optional(),
  // What the Expert says when nothing is to be decided.
  note: expertNoteSchema.optional(),
  // The pictures the team put in a message of theirs (file names).
  pictures: z.array(z.string()).optional(),
});

// The conversation with the kobold, and Doodle.
const talkSchema = z.object({
  // The person's words are marked while the kobold has not taken them in.
  messages: z.array(saidSchema.extend({ waiting: z.literal(true).optional() })),
  writing: z.string().nullable(),
  after: z.array(saidSchema),
  doing: z.enum(DOING_KINDS).nullable(),
  step: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  problem: z.string().nullable(),
  pointed: z.object({ thing: z.string(), times: z.number() }).nullable(),
}) satisfies z.ZodType<ServedTalk>;

// What it heard, with each persona's name and face.
const heardSchema = explorationSchema.shape.heard.element.extend({
  personaName: z.string().nullable(),
  personaFace: faceSchema.nullable(),
});

// The exploration and its board are stored records, sent as they are.
export const explorationPageSchema = z.object({
  exploration: explorationSchema,
  personas: z.array(personaTagSchema),
  heard: z.array(heardSchema),
  board: boardSchema,
  runs: z.array(versionRunSchema),
  canRun: z.boolean(),
  canStartOver: z.boolean(),
  situations: z.object({
    kind: z.enum(["world", "own"]),
    names: z.array(
      z.object({ key: z.string(), name: z.string(), about: z.string() }),
    ),
    current: z.string().nullable(),
    reads: z.boolean(),
    switches: z.number(),
  }),
  tests: z.record(z.string(), testResultSchema.nullable()),
  talk: talkSchema,
  handingOff: z.boolean(),
  unmade: z.array(z.string()),
  card: planCardSchema.nullable(),
  plan: z.string(),
  spec: z.string().nullable(),
  // What the Expert looks at now, when somebody asked or before what
  // they'll get.
  expert: z.object({
    looking: z
      .object({
        kind: z.enum(["plan", "talk", "card", "question"]),
        title: z.string().optional(),
        thing: z.string().optional(),
        ask: z.string().optional(),
      })
      .nullable(),
  }),
  rules: z.array(houseRuleSchema),
  canTest: z.boolean(),
  look: z.record(z.string(), z.string()).default({}),
}) satisfies z.ZodType<ServedPage>;

export type ExplorationsView = z.infer<typeof explorationsViewSchema>;
export type ExplorationRow = z.infer<typeof explorationRowSchema>;
export type ExplorationPage = z.infer<typeof explorationPageSchema>;
export type TestResult = z.infer<typeof testResultSchema>;
export type VersionRun = z.infer<typeof versionRunSchema>;
