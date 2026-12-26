import { createReadStream, statSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { createServer, type Plugin } from "vite";

// npm run prototype:live [-- --port <port>]
// The app's prototype running live (Vite's development server in prototype
// mode), at http://127.0.0.1:<port>/ (5180 when not given): the factory shows it while the
// prototype maker changes the screens, and each change shows within a
// second. The pretend backend's service worker is served from
// prototype/public, so the real app never has it. With FACTORY_WORLD_URL
// set, the pretend backend uses the factory's shared world. With
// FACTORY_LAN_HOST set (the factory lets the owner's devices in), it also
// listens on the network and prints FACTORY_PHONE_URL=, the address a phone
// on the same Wi-Fi opens (the factory shows it as a QR code). With a real
// backend (BACKEND_URL, set by the command that started it in this copy) and
// the factory's mocks (FACTORY_MOCKS_URL), /api goes to the mocks, which pass
// on what they do not answer, and the pretend backend stays off.

const usage = "Usage: npm run prototype:live [-- --port <port>]\n";
let values: { port?: string };
try {
  ({ values } = parseArgs({ options: { port: { type: "string" } } }));
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n${usage}`);
  process.exit(1);
}
const port = Number(values.port ?? "5180");
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  process.stderr.write(`"${values.port ?? ""}" is not a port.\n${usage}`);
  process.exit(1);
}

const root = resolve(import.meta.dirname, "..");
const lan = process.env.FACTORY_LAN_HOST ?? "";
// Vite hands VITE_ settings to the page.
process.env.VITE_FACTORY_WORLD_URL = process.env.FACTORY_WORLD_URL ?? "";
const backend = process.env.BACKEND_URL;
const mocks = process.env.FACTORY_MOCKS_URL;
if (backend && mocks) {
  process.env.BACKEND_URL = mocks;
  process.env.VITE_REAL_BACKEND = "1";
  process.stdout.write(`FACTORY_BACKEND_URL=${backend}\n`);
}
const server = await createServer({
  root,
  configLoader: "native",
  mode: "prototype",
  base: "/",
  plugins: [prototypePublic(resolve(root, "prototype", "public"))],
  server: { host: lan ? "0.0.0.0" : "127.0.0.1", port, strictPort: true },
});
await server.listen();
process.stdout.write(`Prototype live at http://127.0.0.1:${port}/\n`);
if (lan) process.stdout.write(`FACTORY_PHONE_URL=http://${lan}:${port}/\n`);

// Serves the files of prototype/public before Vite's own public folder (the
// app's), so the prototype has both: Vite takes only one public folder.
function prototypePublic(dir: string): Plugin {
  const types: Record<string, string> = {
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".json": "application/json",
  };
  return {
    name: "prototype-public",
    configureServer(dev) {
      dev.middlewares.use((request, response, next) => {
        const path = decodeURIComponent((request.url ?? "/").split("?")[0] ?? "/");
        const file = resolve(dir, `.${path}`);
        const found = statSync(file, { throwIfNoEntry: false });
        if (!file.startsWith(dir + sep) || !found?.isFile()) {
          next();
          return;
        }
        response.setHeader(
          "Content-Type",
          types[extname(file)] ?? "application/octet-stream",
        );
        createReadStream(file).pipe(response);
      });
    },
  };
}
