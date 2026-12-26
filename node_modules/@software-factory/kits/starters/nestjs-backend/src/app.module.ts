import { Module } from "@nestjs/common";
import { CommonModule } from "./common/common.module.js";
import { DatabaseModule } from "./database/database.module.js";
import { OutsideModule } from "./outside/outside.module.js";

/** The whole backend: the shared settings, the database and the outside services. Each feature adds its module here. */
@Module({
  imports: [CommonModule, DatabaseModule, OutsideModule],
})
export class AppModule {}
