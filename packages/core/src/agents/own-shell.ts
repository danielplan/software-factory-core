// A shell of its own, for an agent that works in a copy like any developer:
// every command runs without being judged, and what must not happen is held
// by the computer, also inside a script. The computer is read; written are
// only the agent's own places, a /tmp and caches of its own, so nothing it
// writes is run or trusted outside by itself. The secrets and the sockets
// that reach other programs are not there; a push has nobody to sign in as.
// Claude Code runs each command through the script below (bubblewrap); Codex
// gets the same limits as its sandbox profile (codex-limits.ts). Linux only:
// elsewhere nothing has been tried that holds them.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { join, resolve, sep } from "node:path";

import { GIT } from "@software-factory/knowledge-base";

import { kobbleHome } from "../projects/home.ts";

export type OwnShell = {
  // The project: read, never written, its branches and history too.
  project: string;
  // Where the agent works.
  copies: string;
  // The folder of all copies: the others' are only read.
  allCopies: string;
  // Git branches under this name are the agent's own (`factory/X-1`).
  branches: string;
  // Places of the project it writes all the same (the shared memory).
  memory?: string[];
  // Settings every command of the shell gets, over the computer's.
  env: Record<string, string>;
};

// Where the shell's script and its own /tmp and caches are: in Kobble's home,
// which the shell only reads, so it cannot change what holds its limits.
export type ShellFolders = {
  all: string;
  script: string;
  tmp: string;
  cache: string;
};

export type ShellLimits = {
  folders: ShellFolders;
  readOnly: string[];
  // Written, also inside a folder that is read.
  writable: string[];
  // Inside a writable folder, what is only read all the same.
  kept: string[];
  // Not there at all: the secrets and the sign-ins.
  hidden: string[];
};

// Where a distribution installs bubblewrap.
const BUBBLEWRAP = [
  "/usr/bin/bwrap",
  "/bin/bwrap",
  "/usr/local/bin/bwrap",
].find((file) => existsSync(file));

// What of /run a shell still needs: how names are looked up.
const RUN_KEPT = [
  "/run/systemd/resolve",
  "/run/NetworkManager",
  "/run/resolvconf",
];

let held: boolean | undefined;

// Whether this computer can hold those limits.
export function shellHolds(): boolean {
  held ??=
    process.platform === "linux" &&
    BUBBLEWRAP !== undefined &&
    spawnSync(BUBBLEWRAP, ["--bind", "/", "/", "true"], { timeout: 10_000 })
      .status === 0;
  return held;
}

const cleared = new Set<string>();

export function shellFolders(shell: OwnShell): ShellFolders {
  const key = createHash("sha256")
    .update(`${shell.project}\0${shell.copies}`)
    .digest("hex")
    .slice(0, 16);
  const all = join(kobbleHome(), "shells");
  const folders = {
    all,
    script: join(all, `${key}.sh`),
    tmp: join(all, key, "tmp"),
    cache: join(all, key, "cache"),
  };
  // Its /tmp starts empty with each start of Kobble.
  if (!cleared.has(folders.tmp))
    rmSync(folders.tmp, { recursive: true, force: true });
  cleared.add(folders.tmp);
  mkdirSync(folders.tmp, { recursive: true });
  mkdirSync(folders.cache, { recursive: true });
  return folders;
}

const real = (path: string) =>
  existsSync(path) ? realpathSync(path) : resolve(path);

const within = (path: string, folder: string) =>
  path === folder || path.startsWith(folder + sep);

// The repository's own folder, also for a project that is itself a worktree.
function gitFolder(project: string): string | null {
  const asked = spawnSync(
    GIT,
    ["-C", project, "rev-parse", "--git-common-dir"],
    { encoding: "utf8" },
  );
  return asked.status === 0
    ? real(resolve(project, asked.stdout.trim()))
    : null;
}

// What a commit, a branch and a worktree of the agent's own write in the
// repository, and the other worktrees' folders, which stay as they are.
function gitPlaces(shell: OwnShell, git: string) {
  const branches = [
    join(git, "refs", "heads", shell.branches),
    join(git, "logs", "refs", "heads", shell.branches),
  ];
  const writable = [join(git, "objects"), join(git, "worktrees"), ...branches];
  for (const folder of writable) mkdirSync(folder, { recursive: true });
  const worktrees = join(git, "worktrees");
  const copies = real(shell.copies);
  const kept = readdirSync(worktrees)
    .map((name) => join(worktrees, name))
    .filter((folder) => {
      const file = join(folder, "gitdir");
      return (
        !existsSync(file) ||
        !within(resolve(folder, readFileSync(file, "utf8").trim()), copies)
      );
    });
  // A commit writes new objects only: the packed history stays as it is.
  const packed = [join(git, "objects", "pack"), join(git, "objects", "info")];
  return { writable, kept: [...kept, ...packed.filter(existsSync)] };
}

// The `.env` files git does not keep (the ones it keeps hold no secret:
// everybody with the code has them).
function envFiles(folder: string): string[] {
  const listed = spawnSync(
    GIT,
    [
      "-C",
      folder,
      "ls-files",
      "-z",
      "--others",
      // Installed packages are not walked: it would take seconds each turn.
      "--exclude=node_modules/",
      "--",
      ":(glob)**/.env*",
    ],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  if (listed.status !== 0) return [];
  return listed.stdout
    .split("\0")
    .filter(Boolean)
    .map((file) => join(folder, file));
}

// Where browsers on Linux keep what pages store, installed any of three ways.
const BROWSERS = [
  ".config/google-chrome",
  ".config/chromium",
  ".config/BraveSoftware",
  ".config/microsoft-edge",
  ".config/vivaldi",
  ".config/opera",
  ".mozilla",
  "snap/chromium",
  "snap/firefox",
  ".var/app",
];

// The test accounts' keys, the factory's own tokens, and what signs in.
function secrets(project: string, home: string): string[] {
  const settings = join(project, "factory", "settings");
  return [
    // Kobble's usual home folder too, where this server's is another one.
    ...new Set([
      join(kobbleHome(), "trying"),
      join(home, ".software-factory", "trying"),
    ]),
    join(settings, "owner-token"),
    join(settings, "app-token"),
    // The keys that press the page's buttons, and the browsers that keep one
    // (issue #1221).
    join(home, ".kobble"),
    ...BROWSERS.map((folder) => join(home, folder)),
    join(home, ".ssh"),
    join(home, ".gnupg"),
    join(home, ".config", "gh"),
    join(home, ".git-credentials"),
    join(home, ".config", "git", "credentials"),
    join(home, ".netrc"),
    // An SSH agent listening outside /run and /tmp, which are gone anyway.
    ...[process.env.SSH_AUTH_SOCK ?? ""].filter(
      (path) => path && !/^\/(run|tmp)\//.test(path),
    ),
  ];
}

export function shellLimits(shell: OwnShell, home = homedir()): ShellLimits {
  const folders = shellFolders(shell);
  const project = real(shell.project);
  const git = gitFolder(project);
  const places = git ? gitPlaces(shell, git) : { writable: [], kept: [] };
  return {
    folders,
    readOnly: [
      ...new Set([
        project,
        real(shell.allCopies),
        ...(git ? [git] : []),
        real(folders.all),
      ]),
    ],
    writable: [
      real(shell.copies),
      real(folders.tmp),
      real(folders.cache),
      ...places.writable,
      ...(shell.memory ?? []).filter((path) => existsSync(path)).map(real),
    ],
    kept: places.kept,
    hidden: [
      ...envFiles(project),
      ...envFiles(real(shell.copies)),
      ...secrets(project, home)
        .filter((path) => existsSync(path))
        .map(real),
    ],
  };
}

// A push over the network goes nowhere and nothing signs in, also from a
// script. A push to a folder on this computer stays, as a project's own
// tests make them.
export function shellEnv(shell: OwnShell, tmp: string): Record<string, string> {
  const nowhere = "url.kobble-never-pushes://.pushInsteadOf";
  const git = [
    ["credential.helper", ""],
    // Git's own tidying rewrites what belongs to the project.
    ["maintenance.auto", "false"],
    ["gc.auto", "0"],
    [nowhere, "https://"],
    [nowhere, "http://"],
    [nowhere, "ssh://"],
    [nowhere, "git@"],
  ];
  const { cache } = shellFolders(shell);
  // The browsers already installed are used where they are.
  const browsers = join(homedir(), ".cache", "ms-playwright");
  return {
    TMPDIR: tmp,
    XDG_CACHE_HOME: cache,
    npm_config_cache: join(cache, "npm"),
    // npm warns about pnpm's setting, so only a project with pnpm gets it.
    ...(existsSync(join(shell.project, "pnpm-lock.yaml"))
      ? { npm_config_store_dir: join(cache, "pnpm") }
      : {}),
    YARN_CACHE_FOLDER: join(cache, "yarn"),
    CARGO_HOME: join(cache, "cargo"),
    ...(existsSync(browsers) && !process.env.PLAYWRIGHT_BROWSERS_PATH
      ? { PLAYWRIGHT_BROWSERS_PATH: browsers }
      : {}),
    // Nothing of the desktop session: no windows, no session bus.
    DISPLAY: "",
    WAYLAND_DISPLAY: "",
    XAUTHORITY: "",
    XDG_RUNTIME_DIR: "",
    DBUS_SESSION_BUS_ADDRESS: "",
    GH_TOKEN: "kobble-may-not",
    GITHUB_TOKEN: "kobble-may-not",
    SSH_AUTH_SOCK: "",
    GIT_TERMINAL_PROMPT: "0",
    GIT_CONFIG_COUNT: String(git.length),
    ...Object.fromEntries(
      git.flatMap(([key = "", value = ""], at) => [
        [`GIT_CONFIG_KEY_${String(at)}`, key],
        [`GIT_CONFIG_VALUE_${String(at)}`, value],
      ]),
    ),
    ...shell.env,
  };
}

const word = (text: string) => `'${text.replaceAll("'", "'\\''")}'`;

// Later rules win: the whole computer is read, /run is empty, /tmp is the
// shell's own, then what is read, written, kept and hidden.
export function bubblewrap(limits: ShellLimits): string[] {
  const bind = (kind: string, paths: string[]) =>
    paths.flatMap((path) => [kind, path, path]);
  return [
    BUBBLEWRAP ?? "bwrap",
    ...["--ro-bind", "/", "/"],
    ...["--dev-bind", "/dev", "/dev"],
    ...["--tmpfs", "/run"],
    ...bind("--ro-bind-try", RUN_KEPT),
    ...["--bind", limits.folders.tmp, "/tmp"],
    ...bind("--ro-bind", limits.readOnly),
    ...bind("--bind", limits.writable),
    ...bind("--ro-bind", limits.kept),
    ...limits.hidden.flatMap((path) =>
      statSync(path).isDirectory()
        ? ["--tmpfs", path]
        : ["--ro-bind", "/dev/null", path],
    ),
    "--",
  ];
}

// The script every command of the shell goes through, written again for each
// turn (secrets and worktrees change) at the same path, so a running session
// picks it up.
export function shellScript(shell: OwnShell): string {
  const limits = shellLimits(shell);
  const { script: file } = limits.folders;
  const script = [
    "#!/bin/bash",
    ...Object.entries(shellEnv(shell, "/tmp")).map(
      ([name, value]) => `export ${name}=${word(value)}`,
    ),
    `exec ${bubblewrap(limits).map(word).join(" ")} /bin/bash -c "$1"`,
    "",
  ].join("\n");
  const temp = `${file}.${String(process.pid)}.tmp`;
  writeFileSync(temp, script, { mode: 0o700 });
  renameSync(temp, file);
  return file;
}

// What a session was started with: it starts again when that changed.
export const shellNow = (shell: OwnShell) => [
  shell,
  shellScript(shell),
  shellLimits(shell).hidden,
];
