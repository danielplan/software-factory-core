import "@fontsource-variable/inter";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { inProject, onProjectChange } from "@/api/project";
import { ownBuild } from "@/api/page-build";
import {
  followOtherTabs,
  knock,
  mayPressNow,
  onMayPress,
} from "@/api/page-key";
import { queryClient } from "@/api/query";
import { watchFailedFiles } from "@/api/stale-build";
import { App } from "@/app/app";
import { chosenLocale } from "@/i18n/locale";
import { i18n } from "@/i18n/messages";
import { LanguageProvider } from "@/i18n/use-t";
import { followLogo, THEME_LOADED } from "@/lib/brand";
import { lightOnly } from "@/lib/light-only";
import "./index.css";
import "./stages.css";

// A page left open while the dashboard was built again asks for files that
// are gone: it loads itself again, once per build, at the same address; after
// that it says Kobble was updated (api/stale-build.ts).
watchFailedFiles({
  events: window,
  storage: sessionStorage,
  build: () => ownBuild(document),
  reload: () => {
    window.location.reload();
  },
});

// Whether this browser may press the buttons; what only such a browser reads
// is asked for again once it may.
onMayPress(() => {
  if (mayPressNow()) void queryClient.invalidateQueries();
});
followOtherTabs();
void knock();

// Light only, also for the company's theme once it has loaded; its logo
// as the tab's icon.
const followChoice = () => {
  lightOnly(document.styleSheets);
};

// The company's theme (the server's /theme.css, empty without one), last,
// so its variables win over the factory's own.
// Another project opened: nothing read for the last one is shown for it.
onProjectChange(() => {
  queryClient.clear();
});

const theme = document.createElement("link");
theme.rel = "stylesheet";
theme.href = inProject("/theme.css");
// Each project has its own look: another project opened, its theme.
onProjectChange(() => {
  theme.href = inProject("/theme.css");
});
theme.addEventListener("load", () => {
  followChoice();
  followLogo();
  window.dispatchEvent(new Event(THEME_LOADED));
});
document.head.append(theme);
followChoice();

// The browser's language until the owner's choice is read.
void i18n.changeLanguage(chosenLocale("browser", navigator.languages));

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no element with the id root.");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </QueryClientProvider>
  </StrictMode>,
);
