// Personas on the page: the people on the Testing page (people.tsx), with a
// panel for each. The app mounts it only while Personas is installed.

import type { PageModule } from "@/lib/page-module";

import { People } from "./people";

export const personas: PageModule = {
  id: "personas",
  pages: [],
  sections: { testing: People },
};
