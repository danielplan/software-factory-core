import { createTransport } from "nodemailer";

export type Mail = { to: string; subject: string; text: string };

/**
 * Email, in its one place: the real one and its made-up twin side by side. A
 * feature asks for `Email` and never knows which it got. Every other outside
 * service is a file like this one.
 */
export abstract class Email {
  abstract send(mail: Mail): Promise<void>;
}

/** Sends through the SMTP server the settings name. */
export class RealEmail extends Email {
  constructor(
    private readonly server: string | undefined,
    private readonly from: string | undefined,
  ) {
    super();
  }

  async send(mail: Mail) {
    if (!this.server || !this.from)
      throw new Error("Set SMTP_URL and MAIL_FROM in .env to send email.");
    // Encrypted, unless the address itself says otherwise (?requireTLS=false).
    await createTransport({ url: this.server, requireTLS: true }).sendMail({
      from: this.from,
      ...mail,
    });
  }
}

/** The twin: keeps what would have been sent, newest first. Tests use it too. */
export class MadeUpEmail extends Email {
  readonly sent: (Mail & { at: string })[] = [];

  async send(mail: Mail) {
    this.sent.unshift({ ...mail, at: new Date().toISOString() });
  }
}
