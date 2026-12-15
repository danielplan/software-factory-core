import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  addProject,
  FETCHED_FOLDER,
  kobbleHome,
  listProjects,
  PROJECT_COLORS,
  projectFromLink,
  projectsFile,
  removeProject,
  renameProject,
} from "../src/index.ts";

function computer() {
  const home = mkdtempSync(join(tmpdir(), "projects-home-"));
  return { home };
}

function folder(name: string, company?: string) {
  const root = mkdtempSync(join(tmpdir(), "projects-folder-"));
  const project = join(root, name);
  mkdirSync(project);
  if (company) {
    mkdirSync(join(project, "factory"));
    writeFileSync(
      join(project, "factory", "factory.json"),
      JSON.stringify({ name: company }),
    );
  }
  return project;
}

test("the list lives on this computer, outside any repository", () => {
  const { home } = computer();
  assert.equal(kobbleHome({ SOFTWARE_FACTORY_HOME: home }), home);
  assert.equal(projectsFile(home), join(home, "projects.json"));
  assert.deepEqual(listProjects(home), []);
});

test("a project keeps its name, its folder and a colour, and is named by its company when it has a factory", () => {
  const { home } = computer();
  const shop = addProject(home, folder("shop", "Shop Co"));
  const plain = addProject(home, folder("portal"));
  assert.equal(shop.name, "Shop Co");
  assert.equal(plain.name, "portal");
  assert.ok(PROJECT_COLORS.includes(shop.color));
  assert.notEqual(shop.color, plain.color);
  assert.deepEqual(
    listProjects(home).map((one) => one.id),
    [shop.id, plain.id],
  );
  const kept = JSON.parse(readFileSync(projectsFile(home), "utf8")) as {
    projects: { name: string; folder: string }[];
  };
  assert.equal(kept.projects[0]?.folder, shop.folder);
});

test("a folder is a project once; the same name gets its own id", () => {
  const { home } = computer();
  const one = addProject(home, folder("app"));
  assert.deepEqual(addProject(home, one.folder), one);
  const two = addProject(home, folder("app"));
  assert.notEqual(one.id, two.id);
  assert.equal(listProjects(home).length, 2);
});

test("a folder that is not there is refused", () => {
  const { home } = computer();
  assert.throws(
    () => addProject(home, join(home, "nothing-here")),
    /no folder/i,
  );
});

test("a project is renamed and taken off the list, its folder left alone", () => {
  const { home } = computer();
  const one = addProject(home, folder("one"));
  const two = addProject(home, folder("two"));
  renameProject(home, one.id, "  The first  ");
  assert.equal(listProjects(home)[0]?.name, "The first");
  removeProject(home, one.id);
  assert.deepEqual(
    listProjects(home).map((p) => p.id),
    [two.id],
  );
});

test("a broken list file is read as empty, and the next add makes a new one", () => {
  const { home } = computer();
  writeFileSync(projectsFile(home), "{ not json");
  assert.deepEqual(listProjects(home), []);
  addProject(home, folder("again"));
  assert.equal(listProjects(home).length, 1);
});

test("a GitHub link says which repository to fetch and where it is kept", () => {
  const { home } = computer();
  for (const link of [
    "https://github.com/acme/shop",
    "https://github.com/acme/shop.git",
    "https://github.com/acme/shop/",
    "git@github.com:acme/shop.git",
    "  https://github.com/acme/shop/tree/main  ",
  ]) {
    assert.deepEqual(projectFromLink(link, home), {
      url: "https://github.com/acme/shop.git",
      folder: join(home, FETCHED_FOLDER, "acme-shop"),
      name: "shop",
    });
  }
  assert.equal(projectFromLink("https://example.com/acme/shop", home), null);
  assert.equal(projectFromLink("/Users/me/code/shop", home), null);
  assert.equal(projectFromLink("https://github.com/acme", home), null);
});
