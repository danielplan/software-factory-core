// Loaded into every Node program of a prototype or a trial copy, before its
// own code (NODE_OPTIONS `--import`, closed-copy.ts): only this computer can
// be reached from it, whatever the program or one of its libraries calls.
// Node's permission model refuses all of the network or none of it, so this
// refuses at the one place every TCP and TLS connection goes through
// (net.Socket's connect: http, fetch, SMTP and database clients alike).
// No packages, only Node's own: it must load in any product.
//
// Not covered: programs that are not Node (curl, a Python script), UDP, and
// what a page loads by itself in the browser.

import dns from "node:dns";
import { existsSync, realpathSync } from "node:fs";
import net from "node:net";
import { hostname, networkInterfaces } from "node:os";
import { basename, join } from "node:path";

const env = process.env;

// The real AI, switched on for this one copy by a file in it: whoever tries
// it makes the file and starts the product again.
const realAi = Boolean(
  env.FACTORY_COPY &&
  existsSync(join(env.FACTORY_COPY, "factory", "scratch", "real-ai")),
);
const AI_HOSTS = [
  "anthropic.com",
  "claude.com",
  "claude.ai",
  "openai.com",
  "mistral.ai",
  "generativelanguage.googleapis.com",
];
const AI_ADDRESSES = ["ANTHROPIC_BASE_URL", "OPENAI_BASE_URL"];
// Nothing listens there: an AI program that is not Node (the signed-in
// `claude`) fails too.
const NOWHERE = "http://127.0.0.1:9";

function forget(name: string) {
  Reflect.deleteProperty(env, name);
}

// What the program and everything it starts is told about the AI.
if (realAi) {
  env.FACTORY_REAL_AI = "1";
  for (const name of AI_ADDRESSES) if (env[name] === NOWHERE) forget(name);
} else {
  delete env.FACTORY_REAL_AI;
  for (const name of AI_ADDRESSES)
    if (!isLocal(hostOf(env[name]))) env[name] = NOWHERE;
}

function hostOf(address: string | undefined): string {
  try {
    return new URL(address ?? "").hostname;
  } catch {
    return "";
  }
}

function isLocal(host: string): boolean {
  const name = host.replace(/^\[|\]$/g, "").toLowerCase();
  if (["localhost", "::", "::1", "0.0.0.0"].includes(name)) return true;
  if (name.endsWith(".localhost") || name === hostname().toLowerCase())
    return true;
  const v4 = name.startsWith("::ffff:") ? name.slice(7) : name;
  if (net.isIPv4(v4) && v4.startsWith("127.")) return true;
  // This computer's own addresses on its network (a phone's way in).
  return Object.values(networkInterfaces())
    .flat()
    .some((one) => one?.address === v4);
}

const isAi = (host: string) =>
  AI_HOSTS.some((ai) => host === ai || host.endsWith(`.${ai}`));

// The package manager is let through: a prototype installs its packages
// before it starts, and so does a package's own install script.
function installsPackages(): boolean {
  if (/^(pre|post)?install$/.test(env.npm_lifecycle_event ?? "")) return true;
  let script = process.argv[1] ?? "";
  try {
    script = realpathSync(script);
  } catch {
    // Not a file (node -e).
  }
  return (
    /^(npm|npx|pnpm|yarn|corepack)(-cli)?(\.[cm]?js)?$/.test(
      basename(script),
    ) || /[\\/]node_modules[\\/](npm|corepack)[\\/]/.test(script)
  );
}

// Where a connect call goes; none for a socket file on this computer.
function target(args: unknown[]): { host: string; port: unknown } | null {
  // Node's own callers pass the arguments already gathered in a list.
  const [first, second] = (
    Array.isArray(args[0]) ? args[0] : args
  ) as unknown[];
  if (typeof first === "object" && first !== null) {
    const to = first as { path?: string; host?: string; port?: unknown };
    return to.path ? null : { host: to.host || "localhost", port: to.port };
  }
  if (typeof first === "string" && !/^\d+$/.test(first)) return null;
  return {
    host: typeof second === "string" ? second : "localhost",
    port: first,
  };
}

// Which name a number was looked up for: a library that looks the address up
// itself (Nodemailer) connects by number, and the refusal names the service.
const names = new Map<string, string>();

type Looked = (error: unknown, found: string[] | undefined) => void;
type Lookup = (this: unknown, name: string, ...rest: unknown[]) => void;

function rememberNames(method: "resolve4" | "resolve6") {
  const resolvers = dns.Resolver.prototype as unknown as Record<string, Lookup>;
  const real = resolvers[method];
  resolvers[method] = function (name, ...rest) {
    const done = rest.pop() as Looked;
    const heard: Looked = (error, found) => {
      for (const address of found ?? []) names.set(address, name);
      done(error, found);
    };
    real?.call(this, name, ...rest, heard);
  };
}

function sentence({ host: called, port }: { host: string; port: unknown }) {
  const host = names.get(called) ?? called;
  const twin = existsSync(join(process.cwd(), "src", "outside", "email.ts"))
    ? "src/outside/email.ts"
    : "src/outside/email.ts of the NestJS kit's starter";
  const ai = isAi(host)
    ? ", or, only when the AI is what is being tried, the file factory/scratch/real-ai in this copy and a new start"
    : "";
  return `Refused: a prototype or a trial copy reaches only this computer, not ${host}:${String(port)}; this service needs a made-up twin beside the real one, as in ${twin}${ai}.`;
}

function guard() {
  // A proxy on this computer would pass everything on.
  for (const name of ["HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY"]) {
    forget(name);
    forget(name.toLowerCase());
  }
  delete env.NODE_USE_ENV_PROXY;
  rememberNames("resolve4");
  rememberNames("resolve6");
  const said = new Set();
  const connect = Reflect.get(net.Socket.prototype, "connect") as (
    this: net.Socket,
    ...args: unknown[]
  ) => net.Socket;
  net.Socket.prototype.connect = function (
    this: net.Socket,
    ...args: unknown[]
  ) {
    const to = target(args);
    if (!to || isLocal(to.host) || (realAi && isAi(to.host)))
      return connect.apply(this, args);
    const message = sentence(to);
    if (!said.has(to.host)) process.stderr.write(`${message}\n`);
    said.add(to.host);
    const error = Object.assign(new Error(message), { code: "ECONNREFUSED" });
    process.nextTick(() => this.destroy(error));
    return this;
  };
}

if (!installsPackages()) guard();
