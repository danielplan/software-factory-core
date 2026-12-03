// Retrospectives on the page: its page (#retrospectives), what the look back
// at each built card found. The app mounts it only while Retrospectives is
// installed.

import { History } from "lucide-react";

import type { PageModule } from "@/lib/page-module";

import { RetrospectivesPage } from "./retrospectives-page";

export const retrospectives: PageModule = {
  id: "retrospectives",
  pages: [
    {
      id: "retrospectives",
      Page: RetrospectivesPage,
      sidebar: {
        group: "work",
        icon: <History aria-hidden />,
        color: "#0d9488",
      },
    },
  ],
};
