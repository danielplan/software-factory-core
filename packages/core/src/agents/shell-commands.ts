// The simple commands a line of shell (or PowerShell) holds, for the rules of
// command-rules.ts: the words of each, and whether a loop repeats it. A small
// reader of our own: the parsers on npm either leave out newlines, comments
// and heredocs (shell-quote) or are no longer kept up. It reads what agents
// write; it is not a shell.

export type Command = {
  words: string[];
  // How often loops run it; none when that cannot be told.
  times: number | null;
};

type Token = { word: string } | { op: string };

const OPERATOR = /^(&&|\|\||;;|[;&|\n(){}])/;

// The end of a quoted or bracketed part that starts at `at`.
function closing(text: string, at: number): number {
  const open = text.charAt(at);
  if (open === "'") {
    const end = text.indexOf("'", at + 1);
    return end < 0 ? text.length : end;
  }
  return open === "(" ? closingBracket(text, at) : closingQuote(text, at);
}

// A double quote or a backtick, with what a backslash escapes.
function closingQuote(text: string, at: number): number {
  let i = at + 1;
  while (i < text.length && text.charAt(i) !== text.charAt(at))
    i += text.charAt(i) === "\\" ? 2 : 1;
  return Math.min(i, text.length);
}

// The `)` that closes the `(` at `at`, past quoted parts.
function closingBracket(text: string, at: number): number {
  let depth = 0;
  let i = at + 1;
  while (i < text.length) {
    const char = text.charAt(i);
    if (char === ")" && depth === 0) return i;
    if (char === "(") depth++;
    else if (char === ")") depth--;
    else if (char === '"' || char === "'") i = closing(text, i);
    i += char === "\\" ? 2 : 1;
  }
  return text.length;
}

// Past the bodies of the heredocs opened on the line that ends at `at`: they
// are what is written, not what is run.
function pastHeredocs(text: string, at: number, ends: string[]): number {
  let from = at;
  for (const end of ends.splice(0)) {
    while (from < text.length) {
      const next = text.indexOf("\n", from + 1);
      const to = next < 0 ? text.length : next;
      const line = text.slice(from + 1, to).trim();
      from = to;
      if (line === end) break;
    }
  }
  return from;
}

const HEREDOC = /^<<-?\s*(["']?)([\w.-]+)\1/;

type Reading = {
  text: string;
  tokens: Token[];
  // The word being read; none between words.
  word: string | null;
  // The ends of the heredocs opened on this line.
  ends: string[];
  // Commands inside `$(…)`, run like the ones around them.
  inner: string[];
};

function endWord(reading: Reading): void {
  if (reading.word !== null) reading.tokens.push({ word: reading.word });
  reading.word = null;
}

function add(reading: Reading, more: string): void {
  reading.word = (reading.word ?? "") + more;
}

// A quoted part or a `$(…)`: kept in the word as it stands.
function quoted(reading: Reading, at: number): number {
  const { text } = reading;
  const substitution = text.startsWith("$(", at);
  const from = substitution ? at + 1 : at;
  const end = closing(text, from);
  const inside = text.slice(from + 1, end);
  if (substitution) {
    reading.inner.push(inside);
    add(reading, text.slice(at, end + 1));
  } else {
    add(reading, inside);
    if (text.charAt(at) === '"')
      for (const found of inside.matchAll(/\$\(([^()]*)\)/g))
        reading.inner.push(found[1] ?? "");
  }
  return end;
}

// A comment, to the end of its line.
function comment(text: string, at: number): number {
  const end = text.indexOf("\n", at);
  return end < 0 ? text.length : end - 1;
}

// A heredoc's opening, whose body comes after this line; null otherwise.
function heredoc(reading: Reading, at: number): number | null {
  const found = HEREDOC.exec(reading.text.slice(at));
  if (!found) return null;
  reading.ends.push(found[2] ?? "");
  endWord(reading);
  return at + found[0].length - 1;
}

// An operator (`;`, `&&`, a newline …); null when there is none here.
function operator(reading: Reading, at: number): number | null {
  const { text } = reading;
  const char = text.charAt(at);
  // `2>&1` and `&>` are redirections, not the operator `&`.
  const redirect =
    char === "&" && (text.charAt(at - 1) === ">" || text[at + 1] === ">");
  // Braces inside a word (`{1..5}`, `${name}`) belong to it.
  const brace = /[{}]/.test(char) && reading.word !== null;
  const op = redirect || brace ? null : OPERATOR.exec(text.slice(at, at + 2));
  if (!op) return null;
  endWord(reading);
  reading.tokens.push({ op: op[0] });
  return char === "\n"
    ? pastHeredocs(text, at, reading.ends)
    : at + op[0].length - 1;
}

// A quoted part, a comment or a heredoc's opening; null for anything else.
function special(reading: Reading, at: number): number | null {
  const { text } = reading;
  const char = text.charAt(at);
  if (/["'`]/.test(char) || text.startsWith("$(", at))
    return quoted(reading, at);
  if (char === "#" && reading.word === null) return comment(text, at);
  return char === "<" ? heredoc(reading, at) : null;
}

// Reads what starts at `at`, and says where it ends.
function step(reading: Reading, at: number): number {
  const char = reading.text.charAt(at);
  if (char === "\\") {
    const next = reading.text.charAt(at + 1);
    if (next !== "\n") add(reading, next);
    return at + 1;
  }
  const end = special(reading, at) ?? operator(reading, at);
  if (end !== null) return end;
  if (/\s/.test(char)) endWord(reading);
  else add(reading, char);
  return at;
}

function tokensOf(text: string): { tokens: Token[]; inner: string[] } {
  const reading: Reading = {
    text,
    tokens: [],
    word: null,
    ends: [],
    inner: [],
  };
  let at = 0;
  while (at < text.length) at = step(reading, at) + 1;
  endWord(reading);
  return reading;
}

// Words that stand before a command without being it.
const BEFORE = new Set(["do", "then", "else", "elif", "if", "!", "time"]);

// How often a `for … in <list>` runs; none when the list cannot be counted.
function timesOfList(words: string[]): number | null {
  if (words[1] !== "in") return null;
  let times = 0;
  for (const word of words.slice(2)) {
    const range = /^\{(\d+)\.\.(\d+)\}$/.exec(word);
    const seq = /^\$\(\s*seq\s+(?:(\d+)\s+)?(\d+)\s*\)$/.exec(word);
    const found = range ?? seq;
    if (found) times += Math.abs(Number(found[2]) - Number(found[1] ?? 1)) + 1;
    else if (/[$*?`]/.test(word)) return null;
    else times += 1;
  }
  return times;
}

type Loops = { open: (number | null)[]; next: number | null | undefined };

const product = (all: (number | null)[]): number | null =>
  all.reduce<number | null>(
    (sum, one) => (sum === null || one === null ? null : sum * one),
    1,
  );

// The command these words are, inside the loops open now; none for the words
// of a loop itself.
function commandOf(words: string[], loops: Loops): Command | null {
  let at = 0;
  for (; at < words.length; at++) {
    const word = words[at] ?? "";
    if (word === "done") loops.open.pop();
    else if (word === "do") {
      loops.open.push(loops.next === undefined ? null : loops.next);
      loops.next = undefined;
    } else if (!BEFORE.has(word)) break;
  }
  const rest = words.slice(at);
  const [first] = rest;
  if (first === undefined) return null;
  if (first === "for") {
    loops.next = timesOfList(rest.slice(1));
    return null;
  }
  // A `while` asks its condition again and again, too.
  if (first === "while" || first === "until") {
    loops.next = null;
    const condition = rest.slice(1);
    return condition.length > 0 ? { words: condition, times: null } : null;
  }
  return { words: rest, times: product(loops.open) };
}

export function commandsOf(text: string): Command[] {
  const { tokens, inner } = tokensOf(text);
  const commands: Command[] = [];
  const loops: Loops = { open: [], next: undefined };
  let words: string[] = [];
  const end = () => {
    const command = commandOf(words, loops);
    if (command) commands.push(command);
    words = [];
  };
  for (const token of tokens)
    if ("word" in token) words.push(token.word);
    else end();
  end();
  for (const one of inner) commands.push(...commandsOf(one));
  return commands;
}
