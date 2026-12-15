// The projects Kobble serves, the folder on this computer that holds what is
// set once for all of them, and those settings (the general groups).

export { languageSettings } from "../agents/language-settings.ts";
export { modelSettings } from "../agents/model-setting.ts";
export { adoptGeneralSettings } from "../settings/setting-groups.ts";
export { generalRoot, kobbleHome } from "./home.ts";
export {
  addProject,
  FETCHED_FOLDER,
  listProjects,
  PROJECT_COLORS,
  projectFromLink,
  projectsFile,
  removeProject,
  renameProject,
  setStopped,
  type Project,
} from "./projects.ts";
