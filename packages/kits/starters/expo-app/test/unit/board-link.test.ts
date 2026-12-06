import { followBoard, valuesIn } from '../../prototype/board-link';

// On a phone the prototype follows the factory's board: it shows the
// variant it was opened with, says so, then the one the board shows there.

const factory =
  'https://192.168.1.20:4300/api/kobble/explorations/phone/abcdefgh';
const opened = `exp://192.168.1.20:8081/--/?variant=B&factory=${encodeURIComponent(factory)}`;

const urlOf = (input: string | URL | Request) => {
  if (typeof input === 'string') return input;
  return input instanceof URL ? input.href : input.url;
};

const reply = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

afterEach(() => {
  jest.restoreAllMocks();
});

test('reads the values after /--/ in an Expo Go address', () => {
  expect(valuesIn(opened)).toEqual({ variant: 'B', factory });
  expect(valuesIn('exp://host:8081')).toEqual({});
});

test('shows the variant opened with, then the ones the board shows', async () => {
  const shown: string[] = [];
  const answers = [
    { variant: 'B', turn: 1 },
    { variant: 'A', turn: 2 },
  ];
  const asked: string[] = [];
  let stop = () => undefined as unknown;
  const fetched = jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation((input) => {
      const url = urlOf(input);
      asked.push(url);
      if (url.endsWith('/opened')) return reply(200, {});
      const next = answers.shift();
      if (!next) {
        stop();
        return reply(404, {});
      }
      return reply(200, next);
    });
  stop = followBoard({
    opened,
    show: (one) => shown.push(one),
    name: 'Anna’s iPhone',
  });
  await new Promise((done) => setTimeout(done, 20));
  expect(shown).toEqual(['B', 'A']);
  const [said] = fetched.mock.calls.filter(([url]) =>
    urlOf(url).endsWith('/opened'),
  );
  expect(JSON.parse(said?.[1]?.body as string)).toMatchObject({
    variant: 'B',
    name: 'Anna’s iPhone',
  });
  expect(
    asked
      .filter((url) => url.includes('turn='))
      .map((url) => url.split('turn=')[1]),
  ).toEqual(['-1', '1', '2']);
});

test('asks again after a failed question; without a factory only shows', async () => {
  const shown: string[] = [];
  let calls = 0;
  jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    if (urlOf(input).endsWith('/opened')) return reply(200, {});
    calls += 1;
    return calls === 1 ? Promise.reject(new Error('offline')) : reply(404, {});
  });
  followBoard({ opened, show: (one) => shown.push(one), name: '', retryMs: 1 });
  await new Promise((done) => setTimeout(done, 20));
  expect(calls).toBe(2);
  const alone: string[] = [];
  followBoard({
    opened: 'https://host/?variant=C',
    show: (one) => alone.push(one),
    name: '',
  });
  expect(alone).toEqual(['C']);
});
