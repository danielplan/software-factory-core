import { Controller, Get, Header } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Public } from "../common/access.decorator.js";
import { AppError } from "../common/app-error.js";
import type { Environment } from "../common/environment.js";
import { MadeUpEmail } from "./email.js";
import { isMadeUp } from "./made-up.js";

const escaped = (text: string) =>
  text.replace(/[&<>"]/g, (mark) => `&#${mark.charCodeAt(0)};`);

/**
 * `/api/outside`: what would have been sent, newest first, on one plain page.
 * The real product has no such page.
 */
@Controller("outside")
export class SentController {
  constructor(
    private readonly config: ConfigService<Environment, true>,
    private readonly email: MadeUpEmail,
  ) {}

  @Public()
  @Get()
  @Header("content-type", "text/html; charset=utf-8")
  page() {
    if (!isMadeUp(this.config)) throw new AppError("not_found");
    const mails = this.email.sent.map(
      (mail) =>
        `<article><h2>${escaped(mail.subject)}</h2><p>Email to ${escaped(mail.to)}, ${mail.at}</p><pre>${escaped(mail.text)}</pre></article>`,
    );
    return `<!doctype html><meta charset="utf-8"><title>Sent (made up)</title><h1>Sent (made up)</h1>${mails.join("") || "<p>Nothing yet.</p>"}`;
  }
}
