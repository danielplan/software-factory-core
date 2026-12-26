/**
 * npm run prototype:live -- --port <port>
 *
 * the app's prototype running live: Expo's development server with the
 * pretend backend (prototype/), at http://localhost:<port>/. The factory
 * shows it while its prototype maker changes the screens, and each change
 * shows within seconds. FACTORY_WORLD_URL, when set, gives it the factory's
 * shared made-up world (README.md, "Shared world").
 *
 * When the factory lets the owner's devices in, it says this computer's
 * address on the network in FACTORY_LAN_HOST: then the same server also
 * serves Expo Go on a phone on that network, with the same live changes,
 * and the script prints where (FACTORY_PHONE_URL=exp://<address>:<port>),
 * which the factory shows as a QR code. Once the page answers it prints
 * FACTORY_URL=, the line the factory waits for.
 *
 * With a real backend (EXPO_PUBLIC_API_URL, set by the command that started
 * it in this copy) and the factory's mocks (FACTORY_MOCKS_URL), the app calls
 * the mocks, which pass on what they do not answer, and the pretend backend
 * stays off.
 */
import { parseArgs } from 'node:util';
import { pretendApi } from '../prototype/pretend-backend.ts';
import { startExpo } from './expo.ts';

const { values } = parseArgs({ options: { port: { type: 'string' } } });
const port = Number(values.port);
if (!Number.isInteger(port) || port <= 0) {
  console.error('Usage: npm run prototype:live -- --port <port>');
  process.exit(2);
}

const lan = process.env.FACTORY_LAN_HOST ?? '';
const backend = process.env.EXPO_PUBLIC_API_URL;
const mocks = process.env.FACTORY_MOCKS_URL;
const real = backend ? mocks : undefined;
if (real) console.log(`FACTORY_BACKEND_URL=${backend}`);
const child = startExpo(
  ['start', '--web', '--port', String(port), lan ? '--lan' : '--localhost'],
  {
    EXPO_PUBLIC_PROTOTYPE: '1',
    // A phone reaches the mocks at this computer's address on the network.
    EXPO_PUBLIC_API_URL: real
      ? real.replace('127.0.0.1', lan || '127.0.0.1')
      : pretendApi,
    EXPO_PUBLIC_REAL_BACKEND: real ? '1' : '',
    EXPO_PUBLIC_FACTORY_WORLD_URL: process.env.FACTORY_WORLD_URL ?? '',
    BROWSER: 'none',
    // Expo Go connects to the address the factory named, not one Expo picks.
    ...(lan ? { REACT_NATIVE_PACKAGER_HOSTNAME: lan } : {}),
  },
);
for (const signal of ['SIGTERM', 'SIGINT'] as const)
  process.on(signal, () => {
    child.kill(signal);
    process.exit(0);
  });
child.on('exit', (code) => process.exit(code ?? 1));

const url = `http://localhost:${String(port)}/`;
const until = Date.now() + 180_000;
while (!(await answers(url))) {
  if (Date.now() > until) {
    console.error(`The prototype did not answer on ${url}.`);
    child.kill();
    process.exit(1);
  }
  await new Promise((done) => setTimeout(done, 500));
}
if (lan) console.log(`FACTORY_PHONE_URL=exp://${lan}:${String(port)}`);
console.log(`FACTORY_URL=${url}`);

async function answers(address: string) {
  try {
    await fetch(address, { signal: AbortSignal.timeout(2000) });
    return true;
  } catch {
    return false;
  }
}
