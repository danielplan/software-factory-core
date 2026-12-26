import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Environment } from "../common/environment.js";
import { Email, MadeUpEmail, RealEmail } from "./email.js";
import { isMadeUp } from "./made-up.js";
import { SentController } from "./sent.controller.js";

/** The outside services. A feature that needs one imports this module. */
@Module({
  controllers: [SentController],
  providers: [
    { provide: MadeUpEmail, useFactory: () => new MadeUpEmail() },
    {
      provide: Email,
      inject: [ConfigService, MadeUpEmail],
      useFactory: (
        config: ConfigService<Environment, true>,
        madeUp: MadeUpEmail,
      ) =>
        isMadeUp(config)
          ? madeUp
          : new RealEmail(
              config.get("SMTP_URL", { infer: true }),
              config.get("MAIL_FROM", { infer: true }),
            ),
    },
  ],
  exports: [Email],
})
export class OutsideModule {}
