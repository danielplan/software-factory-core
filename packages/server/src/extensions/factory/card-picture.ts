// A picture in a card's text, on the card's page: an agreed drawing kept in
// an exploration's pictures/ folder, or any picture the team keeps under the
// factory's folder. The card names it by its path from the project's folder.
// Only a picture file under the factory's own folder is given: nothing else
// of the project, and nothing a link in the folder points out to.

import { existsSync, realpathSync, statSync } from "node:fs";
import { extname, isAbsolute, join, relative, sep } from "node:path";

import { FACTORY_FOLDER } from "@software-factory/core";

import { PICTURE_TYPES } from "../../coach/pictures.ts";
import { asked } from "../../asked.ts";
import { FileAnswer, type Route } from "../../http.ts";
import { Refused } from "../../refused.ts";

// The most a picture may weigh (a screenshot is far less).
const LARGEST = 5 * 1024 * 1024;

export function pictureOfFactory(project: string, path: string): FileAnswer {
  const type = PICTURE_TYPES[extname(path).toLowerCase()];
  if (!type || isAbsolute(path))
    throw new Refused(`${path} is not a picture the factory keeps.`);
  const root = join(project, FACTORY_FOLDER);
  const file = join(project, path);
  if (!existsSync(root) || !existsSync(file) || !statSync(file).isFile())
    throw new Refused(`There is no picture ${path}.`);
  // Where it really is, past any link: inside the factory's folder.
  const inside = relative(realpathSync(root), realpathSync(file));
  if (inside === ".." || inside.startsWith(`..${sep}`) || isAbsolute(inside))
    throw new Refused(`${path} is not in the factory's folder.`);
  if (statSync(file).size > LARGEST)
    throw new Refused(`${path} is too large to show.`);
  return new FileAnswer(file, type);
}

export function cardPictureRoute(project: string): Record<string, Route> {
  return {
    "GET /api/kobble/factory/picture": (_body, url) =>
      pictureOfFactory(project, asked(url, "path", "picture")),
  };
}
