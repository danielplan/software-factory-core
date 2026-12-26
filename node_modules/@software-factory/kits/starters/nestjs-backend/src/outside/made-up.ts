import type { ConfigService } from "@nestjs/config";
import type { Environment } from "../common/environment.js";

/**
 * Whether this is a prototype or a trial copy, where every outside service is
 * made up. Only the factory sets both settings, so it is never so in the real
 * product by accident.
 */
export function isMadeUp(config: ConfigService<Environment, true>): boolean {
  const outside: string | undefined = config.get("FACTORY_OUTSIDE", {
    infer: true,
  });
  const copy: string | undefined = config.get("FACTORY_COPY", { infer: true });
  return outside === "made-up" && Boolean(copy);
}
