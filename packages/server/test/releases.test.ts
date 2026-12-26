import assert from "node:assert/strict";
import { test } from "node:test";

import type { ReleaseNotes } from "@software-factory/core";

import { Refused } from "../src/refused.ts";
import { empty, request, routesOf, type World } from "./releases-world.ts";

// The Shipping page's routes with a stand-in GitHub CLI and a stand-in
// kobold (releases-world.ts): what would ship (packed by Parcel, else from
// the cards), the past releases, and shipping.

test("before Parcel packed, the page shows the number and the notes from the cards; once packed, its own", async () => {
  const world = { ...empty(), requests: [request(2), request(1)] };
  const { get, pack, seen, told } = routesOf(world, {
    act: true,
    why: "Because.",
  });
  const before = await get();
  assert.ok(before.connected);
  assert.equal(before.coming.next, "0.1.0");
  assert.equal(before.coming.why, null);
  assert.equal(before.coming.written, false);
  assert.equal(before.coming.notes?.en.length, 2);
  await pack();
  assert.deepEqual(told, ["releases"]);
  const view = await get();
  assert.ok(view.connected);
  assert.equal(view.last, null);
  assert.deepEqual(
    view.coming.merged.map((one) => one.number),
    [1, 2],
  );
  assert.equal(view.coming.why, "Because.");
  assert.equal(view.coming.packing, false);
  assert.deepEqual(view.past, []);
  assert.equal(seen.length, 1, "packed once, and reading asks nothing again");
});

test("only pull requests merged after the last tag are listed, typed by their card's label", async () => {
  const world: World = {
    ...empty(),
    tags: ["v1.4.2", "v1.4.1", "release-9.0.0"],
    releases: [
      {
        tag_name: "v1.4.2",
        body: '<!-- software-factory:why "Only fixes" -->\n## Fixes\n',
        published_at: "2026-11-01T10:00:00Z",
        html_url: "https://github.com/acme/shop/releases/tag/v1.4.2",
        draft: false,
      },
      {
        tag_name: "release-9.0.0",
        body: "x",
        published_at: "2026-10-01T10:00:00Z",
        html_url: "u",
        draft: false,
      },
    ],
    // 1 was released before; 2 and 3 came after; 4 has no merge commit.
    requests: [
      request(1),
      request(2, { title: "Fix the header" }),
      request(3, { labels: [{ name: "type: bug" }] }),
      request(4, { mergeCommit: null }),
    ],
    after: ["sha2", "sha3"],
    issues: [{ number: 102, labels: [{ name: "type: feature" }] }],
  };
  const { get, pack, seen, asked } = routesOf(world, {
    act: false,
    why: "Only fixes and improvements since 1.4.2",
  });
  await pack();
  const view = await get();
  assert.ok(view.connected);
  assert.equal(view.last, "1.4.2");
  assert.deepEqual(
    view.coming.merged.map((one) => [one.number, one.type]),
    [
      [2, "feature"],
      [3, "bug"],
    ],
  );
  assert.equal(view.coming.next, "1.4.3");
  assert.deepEqual(view.past, [
    {
      number: "1.4.2",
      date: "2026-11-01T10:00:00Z",
      url: "https://github.com/acme/shop/releases/tag/v1.4.2",
      why: "Only fixes",
      notes: { en: "## Fixes" },
    },
  ]);
  assert.ok(
    asked.some((args) =>
      args.some((one) => one.endsWith("compare/v1.4.2...main")),
    ),
  );
  await pack();
  await get();
  assert.equal(seen.length, 1, "the same work is judged once");
});

test("something to act on raises the middle number", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
  };
  const { coming, pack } = routesOf(world, {
    act: true,
    why: "Something changes for people: x",
  });
  await pack();
  assert.equal((await coming()).next, "1.5.0");
});

test("nothing new since the last release: an empty list, no kobold asked, nothing to release", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(1)],
    after: [],
  };
  const { get, pack, call, seen } = routesOf(world, "fails");
  await pack();
  const view = await get();
  assert.ok(view.connected);
  assert.deepEqual(view.coming.merged, []);
  assert.equal(view.coming.next, null);
  assert.equal(seen.length, 0);
  await assert.rejects(
    call("POST /api/releases", { number: "1.4.4", seen: "x" }),
    /Nothing was merged since 1.4.3/,
  );
  await assert.rejects(
    call("POST /api/releases/change", { line: "Shorter" }),
    /Nothing was merged since 1.4.3/,
  );
});

test("when Parcel cannot judge, the next patch and the cards' notes can still ship", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
  };
  const { coming, pack, post, seen } = routesOf(world, "fails");
  await pack();
  const shown = await coming();
  assert.equal(shown.next, "1.4.4");
  assert.equal(shown.why, null);
  assert.equal(shown.written, false);
  assert.deepEqual(await post("1.4.4"), { number: "1.4.4" });
  assert.equal(seen.length, 1, "not asked again for the same work right away");
});

test("Release now makes the tag on the main branch and the release with its notes, and tells the page", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [
      request(5, {
        title: "Crash on empty cart",
        labels: [{ name: "type: bug" }],
      }),
    ],
    after: ["sha5"],
  };
  const { post, pack, asked, told, seen } = routesOf(world, {
    act: false,
    why: "Only fixes",
  });
  await pack();
  assert.deepEqual(await post(" 1.4.4 "), { number: "1.4.4" });
  assert.equal(seen.length, 1, "Ship asks no kobold again");
  const create = asked.find((args) => args[0] === "release");
  assert.ok(create);
  assert.deepEqual(create.slice(0, 8), [
    "release",
    "create",
    "v1.4.4",
    "--repo",
    "acme/shop",
    "--target",
    "main-sha",
    "--title",
  ]);
  assert.equal(create[8], "1.4.4");
  assert.equal(create[9], "--notes");
  assert.equal(
    create[10],
    [
      '<!-- software-factory:why "Only fixes" -->',
      "- Fixed: **Crash on empty cart**",
      "",
      "Pull requests: [#5](https://github.com/acme/shop/pull/5)",
      "",
    ].join("\n"),
  );
  assert.deepEqual(told, ["releases", "releases"]);
});

test("a number that is wrong, not higher or already a tag is refused before anything is made", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
  };
  const { post, asked } = routesOf(world, { act: false, why: "Only fixes" });
  await assert.rejects(post("one"), /not a release number/);
  await assert.rejects(post("1.4.3"), /already/);
  await assert.rejects(post("1.2.0"), /not higher/);
  await assert.rejects(post(undefined), /Say which number/);
  assert.ok(!asked.some((args) => args[0] === "release"));
});

test("a refusal from GitHub comes back as a plain refusal", async () => {
  const world = {
    ...empty(),
    requests: [request(5)],
    refuse: "HTTP 403: Resource not accessible",
  };
  const { post, told, pack } = routesOf(world, { act: false, why: "x" });
  await pack();
  told.length = 0;
  await assert.rejects(post("0.1.0"), (error) => {
    assert.ok(error instanceof Refused);
    assert.match(error.message, /Resource not accessible/);
    return true;
  });
  assert.deepEqual(told, []);
});

test("without a connected repository the Settings message comes back", async () => {
  const { get, post } = routesOf(empty(), "fails", false);
  const view = await get();
  assert.ok(!view.connected);
  assert.match(
    view.problem,
    /Connect one in \[Settings\]\(\/settings\), under Where work is tracked\./,
  );
  await assert.rejects(post("1.0.0"), /Connect one in \[Settings\]/);
});

test("Parcel drafts the notes in English, Italian and German; Ship folds them into one text", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5, { labels: [{ name: "type: feature" }] })],
    after: ["sha5"],
  };
  const notes: ReleaseNotes = {
    en: [{ kind: "New", title: "Export.", text: "Save the list." }],
    it: [{ kind: "New", title: "Esporta.", text: "Salva la lista." }],
    de: [{ kind: "New", title: "Export.", text: "Liste speichern." }],
  };
  const { coming, post, pack, asked, seen } = routesOf(world, {
    act: false,
    why: "Only new things",
    notes,
  });
  await pack();
  assert.deepEqual((await coming()).notes, notes);
  await post("1.4.4");
  assert.equal(seen.length, 1);
  const body = String(asked.find((args) => args[0] === "release")?.[10]);
  assert.match(
    body,
    /^<!-- software-factory:why "Only new things" -->\n- New: \*\*Export\.\*\* Save the list\.\n\nPull requests: /,
  );
  assert.match(
    body,
    /<details lang="it">\n<summary>Italiano<\/summary>\n\n- New: \*\*Esporta\.\*\* Salva la lista\./,
  );
  assert.match(body, /<details lang="de">/);
});

test("past releases give their notes by language", async () => {
  const world: World = {
    ...empty(),
    tags: ["v1.0.0"],
    releases: [
      {
        tag_name: "v1.0.0",
        body: '- New: **A.** B.\n\n<details lang="it">\n<summary>Italiano</summary>\n\n- New: **A it.** B.\n\n</details>\n',
        published_at: "2026-11-01T10:00:00Z",
        html_url: "u",
        draft: false,
      },
      {
        tag_name: "v1.1.0",
        body: "draft",
        published_at: null,
        html_url: "u",
        draft: true,
      },
    ],
  };
  const { get } = routesOf(world, "fails");
  const view = await get();
  assert.ok(view.connected);
  assert.deepEqual(
    view.past.map((one) => one.notes),
    [{ en: "- New: **A.** B.", it: "- New: **A it.** B." }],
  );
});

test("the code's version, when ahead of the last release, is the number, and the kobold's reason only shows when it fits", async () => {
  const world: World = {
    ...empty(),
    tags: ["v0.15.5"],
    requests: [request(5)],
    after: ["sha5"],
    files: {
      "package.json": JSON.stringify({ name: "core", private: true }),
      "packages/core/src/version.ts": 'export const CORE_VERSION = "0.15.6";\n',
    },
  };
  const { get, post, pack, coming, asked, seen } = routesOf(world, {
    act: true,
    why: "Something changes for people: x",
  });
  await pack();
  const answer = await coming();
  assert.equal(answer.next, "0.15.6", "not 0.16.0: the code says 0.15.6");
  assert.equal(answer.why, null, "a reason for a minor is not shown");
  assert.match(
    String(seen[0]),
    /The code already says the next version is 0\.15\.6\./,
  );
  const view = await get();
  assert.ok(view.connected);
  assert.equal(view.coming.next, "0.15.6");
  assert.equal(view.coming.declared, "0.15.6");
  assert.equal(view.coming.why, null);
  await assert.rejects(
    post("0.16.0"),
    /The code says the next version is 0\.15\.6/,
  );
  assert.ok(!asked.some((args) => args[0] === "release"));
  await post("0.15.6");
  const body = String(asked.find((args) => args[0] === "release")?.[10]);
  assert.doesNotMatch(body, /software-factory:why/);
});

test("a version in the code that is not ahead of the last release leaves the number to the tags; reading the page soon again reads the code once", async () => {
  const world: World = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
    files: { "package.json": JSON.stringify({ version: "1.4.3" }) },
  };
  const { get, asked, post } = routesOf(world, {
    act: false,
    why: "Only fixes",
  });
  const reads = () => asked.filter((a) => a.join(" ").includes("/contents/"));
  await get();
  await get();
  assert.equal(reads().length, 2, "the two files, read once");
  await post("1.4.4");
  assert.equal(reads().length, 4, "shipping reads the code again");
});

test("a number the team types that goes up another way gets no kobold's reason on the release", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
  };
  const { post, pack, asked } = routesOf(world, {
    act: false,
    why: "Only fixes",
  });
  await pack();
  await post("1.5.0");
  const body = String(asked.find((args) => args[0] === "release")?.[10]);
  assert.doesNotMatch(body, /software-factory:why/);
});

test("after Release the page shows the new last release and no number of the one made", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
  };
  const { get, post, pack } = routesOf(world, {
    act: false,
    why: "Only fixes",
  });
  await pack();
  await post("1.4.4");
  // Nothing was merged since the new tag.
  world.after = [];
  const view = await get();
  assert.ok(view.connected);
  assert.equal(view.last, "1.4.4");
  assert.equal(view.coming.next, null);
  assert.deepEqual(view.coming.merged, []);
});
