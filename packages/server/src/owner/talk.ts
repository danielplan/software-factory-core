// An exploration as the owner's assistant reads it out: the talk with Doodle
// (the last messages, or all), what Doodle is still at, the choices still
// open, and the hand-off.

type Message = { from?: string; text?: string };
type Option = { key?: string; name?: string; difference?: string };
type Thing = {
  kind?: string;
  agreed?: boolean;
  id?: string;
  title?: string;
  options?: Option[];
  chosen?: string | null;
  ownWords?: boolean;
  recommended?: string | null;
};
export type Talk = {
  messages?: Message[];
  writing?: unknown;
  doing?: unknown;
  problem?: string | null;
};
export type ExplorationRead = {
  exploration: { id: string; title: string; status: string };
  talk?: Talk;
  board?: { things?: Thing[] };
  handingOff?: unknown;
  card?: { number?: number; url?: string } | null;
};

const LAST = 6;

// Whether Doodle is still answering: writing, at work, or not yet started on
// the owner's last words.
export function answering(talk: Talk | undefined): boolean {
  if (!talk) return true;
  if (talk.writing || talk.doing) return true;
  return talk.messages?.at(-1)?.from === "you";
}

// Its lines, for the owner's assistant to read and pass on.
export function explorationLines(
  read: ExplorationRead,
  address: string,
  all: boolean,
): string[] {
  const { exploration, talk } = read;
  const messages = talk?.messages ?? [];
  const lines = [
    `${exploration.id} · ${exploration.title} · ${exploration.status}`,
    `Page: ${address}/explorations/${exploration.id}`,
    ...(all ? messages : messages.slice(-LAST)).map(
      (one) =>
        `\n[${one.from === "you" ? "owner" : "Doodle"}] ${clean(one.text)}`,
    ),
  ];
  return [
    ...lines,
    ...stateLines(read),
    ...openChoices(read).flatMap(choiceLines),
  ];
}

// What Doodle is still at, its problem, and the hand-off.
function stateLines({ talk, card, handingOff }: ExplorationRead): string[] {
  const lines: string[] = [];
  if (talk?.writing || talk?.doing) lines.push("\n… Doodle is still at it.");
  if (talk?.problem) lines.push(`\nProblem: ${talk.problem}`);
  if (card?.number) lines.push(`\nHanded off as card #${String(card.number)}.`);
  else if (handingOff) lines.push("\nBeing handed off.");
  return lines;
}

function openChoices(read: ExplorationRead): Thing[] {
  return (read.board?.things ?? []).filter(
    (thing) => thing.kind === "choice" && !thing.agreed && !thing.ownWords,
  );
}

function choiceLines(choice: Thing): string[] {
  const marks = [
    choice.recommended ? `Doodle recommends ${choice.recommended}` : "",
    choice.chosen ? `picked ${choice.chosen}, not agreed yet` : "",
  ].filter(Boolean);
  const said = marks.length > 0 ? ` (${marks.join("; ")})` : "";
  return [
    `\nOpen choice: ${choice.title ?? choice.id ?? ""}${said}`,
    ...(choice.options ?? []).map(
      (option) =>
        `  ${option.key ?? ""}: ${option.name ?? ""} - ${option.difference ?? ""}`,
    ),
  ];
}

// The words without the kobold's step marks.
function clean(text: string | undefined): string {
  return (text ?? "").replace(/<!--[\s\S]*?-->\s*/g, "").trim();
}
