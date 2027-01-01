// The core's published API: what extensions, kits and a company's factory
// may use. Anything not exported here is the core's own and may change in
// any release; a change to what is here is said in its commit message, with
// a migration when a company has to act.

export {
  COMPANY_FILE,
  companySchema,
  readCompany,
  type Company,
} from "./company/company.ts";
export {
  defineExtension,
  defineKit,
  type Detected,
  type Extension,
  type ExtensionFile,
  type Guide,
  type McpServer,
  type Slot,
  SLOTS,
  type StageSpec,
  type Check,
  type View,
  type ViewItem,
  VIEW_ICONS,
  type Kit,
  type KitFile,
} from "./extensions/extension.ts";
export {
  readItems,
  type ShownPart,
  type ShownView,
  shownView,
} from "./extensions/views.ts";
export { fillsOf, type SlotState, slotsOf } from "./extensions/slots.ts";
export * from "./extensions/exports.ts";
export {
  addPart,
  BUILD_STAGE,
  cardCourse,
  type Course,
  DONE_STAGE,
  isHeld,
  type Kept,
  keptIn,
  labelledStage,
  type Move,
  type Moved,
  moveWork,
  type OnBoard,
  openChecks,
  type Outcome,
  passCheck,
  pieceOf,
  stageLabel,
  stageOfCard,
  type Work,
  withKept,
  withoutKept,
} from "./work/work.ts";
export { copyStarter, starterName } from "./extensions/starter.ts";
export {
  OWN_EXTENSIONS_KEY,
  ownExtensionsOn,
  ownExtensionsSettings,
  readTeamExtensions,
  TEAM_EXTENSION_FILE,
  TEAM_EXTENSIONS_FOLDER,
  withTeamExtensions,
} from "./extensions/team.ts";
export {
  assembleFactory,
  type Available,
  type Factory,
  type KnownProduct,
} from "./extensions/registry.ts";
export { type InCopy, loadFactory, prepareFactory } from "./load.ts";
export {
  addressOf,
  envOf,
  linkOf,
  portOf,
  readSettings,
} from "./parts/addresses.ts";
export {
  AREAS,
  checkParts,
  inStartOrder,
  PART_TYPES,
  partSchema,
  type Area,
  type Part,
  type PartType,
} from "./parts/part.ts";
export {
  findProducts,
  PRODUCT_FILE,
  PRODUCTS_FOLDER,
} from "./products/find-products.ts";
export {
  detectProducts,
  idFrom,
  withFreePorts,
  type Candidate,
} from "./setup/detect.ts";
export {
  addProduct,
  createFactoryFolder,
  hasFactory,
  DOCS_FOLDER,
  FACTORY_FOLDER,
  findFactory,
  knowledgeBaseOf,
  pointToFactory,
  projectOf,
  saveCompany,
  type Templates,
} from "./setup/factory-folder.ts";
export * from "./setup/exports.ts";
export {
  productSchema,
  readProduct,
  type Product,
  type ProductFile,
} from "./products/product.ts";
export type { Screen } from "./products/screens.ts";
export * from "./products/verify-parts.ts";
export {
  changeEnvText,
  checkChanges,
  checkGroups,
  groupView,
  moveFormerValues,
  readGroup,
  saveGroup,
  SECRET_SET,
  settingGroupSchema,
  type Changes,
  type GroupView,
  type SettingField,
  type SettingGroup,
  type SettingView,
} from "./settings/setting-groups.ts";
export * from "./agents/claude.ts";
export { type OwnShell, shellHolds } from "./agents/own-shell.ts";
export { refusedCommand } from "./agents/command-rules.ts";
export {
  CLAUDE_UNREACHABLE,
  MERGE_GOES_FIRST,
  MERGE_HOLD_OVER,
  describeEvent,
  formatDuration,
  TOOL_FAILED,
} from "./agents/activity.ts";
export { Codex, type CodexModel, type CodexStatus } from "./agents/codex.ts";
export { CODEX_STOPPED } from "./agents/codex-app-server.ts";
export { CODEX_DOES_NOT_RUN, CodexOutOfReach } from "./agents/codex-errors.ts";
export { CODEX_UNKNOWN_SETTING } from "./agents/codex-check.ts";
export * from "./agents/model-setting.ts";
export {
  askOverMinutes,
  builderModel,
  builderSettings,
  mergesOnGreen,
  parallelCards,
} from "./agents/builder-settings.ts";
export {
  answerIn,
  chooseLanguage,
  isLanguageChoice,
  type Language,
  LANGUAGES,
  type LanguageChoice,
  languageChoice,
} from "./agents/language-settings.ts";
export * from "./agents/computer-name.ts";
export * from "./agents/usage-settings.ts";
export {
  KEEP_TEAM_FILE,
  keepTeamFile,
  PERSONAL_FILE,
  TEAM_FILE,
} from "./settings/team-file.ts";
export * from "./agents/process-exports.ts";
export {
  changedFiles,
  settingsFromExamples,
  stageAllButSettings,
} from "./copies/settings-files.ts";
export { KOBBLE_COMMITS, putBack, snapshotOf } from "./copies/snapshot.ts";
export {
  retryWhileLocked,
  Workspace,
  type CopySettings,
} from "./copies/workspace.ts";
export { run } from "./processes.ts";
export { runBehind } from "./run-behind.ts";
export { type ProgramEnd, whyUnfinished } from "./how-it-ended.ts";
export * from "./log/exports.ts";
export { alreadyFor, titleOf } from "./kobble/already.ts";
export { UNNAMED } from "./kobble/unnamed.ts";
export {
  DOING_KINDS,
  doingOf,
  type DoingKind,
  type Stage,
  stageOf,
} from "./kobble/doing.ts";
export {
  type Face,
  faceFor,
  faceFrom,
  type PersonaColor,
  type PersonaHat,
  faceOf,
  PERSONA_COLORS,
  PERSONA_HATS,
} from "./kobble/face.ts";
export {
  liveExportSchema,
  type LiveEvent,
  type LiveExport,
} from "./kobble/live.ts";
export * from "./kobble/exports.ts";
export { type Running, runningName, runsApp } from "./kobble/running.ts";
export {
  type Already,
  type Board,
  type BoardLink,
  type Exploration,
  type Heard,
  type KobblePersona,
  type KobbleSignal,
  SIGNAL_SOURCES,
  SIGNAL_TYPES,
  type SignalStep,
  type Thing,
} from "./kobble/schemas.ts";
export * from "./kobble/persona-tests-public.ts";
export type { SyncState } from "./kobble/read-position.ts";
export {
  REPRO_BODY_MOST,
  type Repro,
  type ReproAction,
  type ReproRequest,
  reproText,
} from "./kobble/repro.ts";
export { checkKobbleIn } from "./kobble/check.ts";
export {
  type SituationName,
  Situations,
  worldFolder,
} from "./kobble/situations.ts";
export * from "./kobble/general-world.ts";
export * from "./kobble/states-file.ts";
export * from "./kobble/world.ts";
export * from "./kobble/local-work.ts";
export * from "./kobble/ignored.ts";
export * from "./kobble/ask.ts";
export * from "./kobble/interactive-sketch.ts";
export * from "./kobble/conversation.ts";
export * from "./kobble/expert-findings.ts";
export * from "./kobble/memory-note.ts";
export { heardOf } from "./kobble/idea-named.ts";
export {
  KOBBLE_FOLDER,
  type KobbleKind,
  type KobbleKinds,
  KobbleRefused,
  KobbleStore,
} from "./kobble/store.ts";
export {
  type Finding,
  takeInEvents,
  takeInFindings,
} from "./kobble/take-in.ts";

export {
  compareVersions,
  CORE_VERSION,
  FIRST_VERSION,
  RELEASE_SOURCE,
  releaseOf,
} from "./version.ts";

export {
  bodySections,
  changeLine,
  changesOf,
  joinReleases,
  type KeptRelease,
  keptReleaseSchema,
  notesIn,
  notesOfBody,
  RELEASE_CHANGE_KINDS,
  RELEASE_NOTES_FILE,
  type ReleaseChange,
  releaseBody,
  releaseChangeSchema,
  type ReleaseNotes,
  releaseNotesFileSchema,
  releaseNotesSchema,
  versionOfTag,
} from "./release-notes.ts";
