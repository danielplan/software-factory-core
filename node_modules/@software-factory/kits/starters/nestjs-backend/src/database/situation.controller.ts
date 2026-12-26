import { Controller, HttpCode, Inject, Param, Post } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Public } from "../common/access.decorator.js";
import { AppError } from "../common/app-error.js";
import type { Environment } from "../common/environment.js";
import { isMadeUp } from "../outside/made-up.js";
import { DRIZZLE, type DrizzleClient } from "./database.js";
import * as schema from "./schema.js";
import { replaceWith, situationsIn, tablesOf } from "./situations.js";

/** "Sold out", "sold-out" and "sold out" name one situation. */
const plain = (name: string) => name.trim().toLowerCase().replaceAll(" ", "-");

/**
 * `POST /api/situation/<key>`: this copy's data replaced by a made-up
 * situation (`npm run situation -- <key>`). The real product has no such
 * address, so its data is never touched.
 */
@Controller("situation")
export class SituationController {
  constructor(
    private readonly config: ConfigService<Environment, true>,
    @Inject(DRIZZLE) private readonly db: DrizzleClient,
  ) {}

  @Public()
  @Post(":key")
  @HttpCode(200)
  async load(@Param("key") key: string) {
    if (!isMadeUp(this.config)) throw new AppError("not_found");
    const all = situationsIn();
    const found = all.find(
      (one) =>
        one.key === plain(key) || plain(one.situation.name) === plain(key),
    );
    if (!found)
      throw new AppError("unknown_situation", {
        known: all.map((one) => one.key).join(", "),
      });
    await replaceWith(this.db, found.situation, tablesOf(schema));
    return { situation: found.key, name: found.situation.name };
  }
}
