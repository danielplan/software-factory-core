// This computer's phone simulators (GET /api/kobble/factory/phone) and the
// one Try it opens.

import { z } from "zod";

const platform = z.enum(["android", "ios"]);
export type Platform = z.infer<typeof platform>;

const why = z.enum(["expo-go", "no-boot", "other"]);

const platformState = z.object({
  platform,
  state: z.enum(["ready", "missing", "broken", "unchecked", "checking"]),
  missing: z.array(z.enum(["sdk", "avd", "kvm", "xcode"])),
  why: why.optional(),
  detail: z.string().optional(),
});
export type PlatformState = z.infer<typeof platformState>;

export const phoneViewSchema = z.object({
  phoneApp: z.boolean(),
  dismissed: z.boolean(),
  platforms: z.array(platformState),
});
export type PhoneView = z.infer<typeof phoneViewSchema>;

export const simulatorSchema = z.object({
  platforms: z.array(platform),
  ready: z.array(platform),
  state: z.enum(["idle", "waiting", "starting", "open", "failed"]),
  why: z.enum([...why.options, "memory"]).nullable(),
  detail: z.string().nullable(),
});
export type SimulatorView = z.infer<typeof simulatorSchema>;
