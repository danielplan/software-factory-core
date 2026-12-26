// npm run deps:check, doctor and versions:fit: the package versions against
// the Expo version the app is on. Expo says online which versions fit today,
// so each of its small releases would turn an untouched app red. A newer small
// release is therefore only said, and fails when this change touches the
// packages: those package.json names, or the lock file. A package from another Expo version (another
// major, or minor before 1.0, than expected) always fails.
//
//   node scripts/check-versions.cjs          the versions (deps:check)
//   node scripts/check-versions.cjs doctor   Expo's doctor
//   node scripts/check-versions.cjs fit      brought to what Expo expects today
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const LOCK = 'package-lock.json';
const PACKAGE_FILES = ['package.json', LOCK];
const GIT = process.platform === 'win32' ? 'git.exe' : 'git';

// A package's program, from where its package.json is found. Each is named in
// full where it is resolved, so knip sees that it is used.
const program = (manifest, bin) =>
  path.join(path.dirname(manifest), 'bin', bin);

// The packages Expo expects another version of.
function outdated() {
  const args = [
    program(require.resolve('expo/package.json'), 'cli'),
    'install',
    '--check',
    '--json',
    '--npm',
  ];
  const done = spawnSync(process.execPath, args, {
    cwd: root,
    encoding: 'utf8',
  });
  const start = (done.stdout ?? '').search(/^\{/m);
  if (start === -1)
    throw new Error(
      `Expo could not check the versions.\n${done.stdout}${done.stderr}`,
    );
  return JSON.parse(done.stdout.slice(start)).dependencies;
}

function git(...args) {
  const done = spawnSync(GIT, args, { cwd: root, encoding: 'utf8' });
  return done.status === 0 ? done.stdout.trim() : '';
}

// What in a package.json names packages; a change elsewhere (a script) adds
// or changes none. The same whatever order it is written in.
function packagesNamed(text) {
  const data = JSON.parse(text || '{}');
  const named = [
    data.dependencies,
    data.devDependencies,
    data.peerDependencies,
    data.optionalDependencies,
    data.overrides,
    data.expo?.install?.exclude,
  ];
  return JSON.stringify(named, (key, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort())
      : value,
  );
}

// Whether this change touches the packages, comparing the files as they are
// with where the branch left the main one. False when git cannot tell (no
// repository, no main branch).
function touchesPackages() {
  const mains = [
    'origin/HEAD',
    'origin/main',
    'origin/master',
    'main',
    'master',
  ];
  let left = '';
  for (const main of mains) left ||= git('merge-base', 'HEAD', main);
  if (!left) return false;
  const before = git('show', `${left}:./package.json`);
  const now = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
  return (
    packagesNamed(before) !== packagesNamed(now) ||
    Boolean(
      git('status', '--porcelain', '--', LOCK) ||
      git('diff', '--name-only', left, 'HEAD', '--', LOCK),
    )
  );
}

// "58" for ~58.0.19, "0.88" for 0.88.2: what a small release leaves as it is.
function line(version) {
  const [, major, minor] = /(\d+)(?:\.(\d+))?/.exec(version ?? '') ?? [];
  return major === '0' ? `0.${minor}` : major;
}

const otherExpo = (one) =>
  line(one.actualVersion) !== line(one.expectedVersionOrRange);

const said = (one) =>
  `  ${one.packageName} ${one.actualVersion} (Expo expects ${one.expectedVersionOrRange})`;

function checkVersions() {
  const behind = outdated();
  if (behind.length === 0)
    return console.log('The package versions fit this Expo version.');
  const others = behind.filter(otherExpo);
  if (others.length > 0) {
    console.error(
      [
        'These packages belong to another Expo version:',
        ...others.map(said),
      ].join('\n'),
    );
  } else if (!touchesPackages()) {
    console.log(
      [
        'Newer small releases are out. This change touches no package, so it passes:',
        ...behind.map(said),
      ].join('\n'),
    );
    return console.log('To take them: npm run versions:fit');
  } else {
    console.error(
      [
        'This change touches the packages, so they are checked in full:',
        ...behind.map(said),
      ].join('\n'),
    );
  }
  console.error('To fit them: npm run versions:fit');
  process.exitCode = 1;
}

// Expo's doctor, with its versions check only when this change touches them.
function doctor() {
  const env = { ...process.env };
  if (!touchesPackages()) env.EXPO_DOCTOR_SKIP_DEPENDENCY_VERSION_CHECK = '1';
  const done = spawnSync(
    process.execPath,
    [program(require.resolve('expo-doctor/package.json'), 'expo-doctor.js')],
    { cwd: root, env, stdio: 'inherit' },
  );
  process.exitCode = done.status ?? 1;
}

function install() {
  // npm sets npm_execpath for its scripts: the same npm, on every system.
  const npm = process.env.npm_execpath;
  if (!npm) throw new Error('Run with npm run versions:fit');
  const done = spawnSync(process.execPath, [npm, 'install', '--prefix', root], {
    cwd: root,
    stdio: 'inherit',
  });
  if (done.status !== 0) throw new Error('npm install failed.');
}

// Writes the expected versions into package.json and installs them. Not
// `expo install --fix`: it stops half way at a config plugin it cannot write
// into app.config.ts. A newer `expo` may expect newer versions still, hence
// the rounds. Never fails: without internet the versions stay.
function fit() {
  const files = PACKAGE_FILES.map((name) => path.join(root, name)).filter(
    (file) => fs.existsSync(file),
  );
  const before = files.map((file) => [file, fs.readFileSync(file)]);
  const file = path.join(root, 'package.json');
  try {
    for (let round = 0; round < 3; round += 1) {
      const behind = outdated();
      if (behind.length === 0) return;
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      for (const one of behind)
        data[one.packageType][one.packageName] = one.expectedVersionOrRange;
      fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
      install();
    }
  } catch (error) {
    for (const [name, content] of before) fs.writeFileSync(name, content);
    const [why] = error.message.split('\n');
    console.log(`The versions stay as the starter has them: ${why}`);
  }
}

const run = { doctor, fit }[process.argv[2]] ?? checkVersions;
try {
  run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
