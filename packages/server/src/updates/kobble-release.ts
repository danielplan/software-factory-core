// Kobble's own releases: whether one newer than the factory this project runs
// is out (the core's release-<version> tags), looked at when the factory
// starts and then every hour, with the pull request of its upgrade. Kobble
// makes that pull request itself (self-upgrade.ts), no card and no builder:
// by itself when the team lets updates come by themselves, and then merges
// it too, else when the owner presses Upgrade. Once it is merged, every
// computer takes it with its next update (project-updates.ts), installs it
// and starts the factory again on it (served.ts).

import { compareVersions } from "@software-factory/core";

import type { PullRequest } from "../code-host.ts";
import { upgradeBranch, type UpgradeStage } from "./self-upgrade.ts";
import { type UpgradeProblem, upgradeProblem } from "./upgrade-problem.ts";

export type ReleaseView = {
  // The newest release, when it is newer than this factory's; else null.
  newest: string | null;
  // The pull request of its upgrade, once there is one.
  pullRequest: {
    number: number;
    url: string;
    state: PullRequest["state"];
  } | null;
  // Where the upgrade is while Kobble makes it; null when it does not run.
  upgrading: UpgradeStage | null;
  // Why the last upgrade stopped; null when it did not.
  problem: UpgradeProblem | null;
};

// The newest version among the core's tags ("refs/tags/release-0.12.0"),
// when it is newer than the one given.
export function newerRelease(tags: string[], current: string): string | null {
  const versions = tags
    .map((tag) => /release-(\d+\.\d+\.\d+)$/.exec(tag.trim())?.[1])
    .filter((version): version is string => version !== undefined)
    .sort(compareVersions);
  const newest = versions.at(-1) ?? null;
  return newest && compareVersions(newest, current) > 0 ? newest : null;
}

type ReleasesOptions = {
  current: string;
  // The core's tags, as `git ls-remote --tags` lists them; null when GitHub
  // cannot be reached.
  tags: () => Promise<string[] | null>;
  // The pull request from a branch on the project's code host, or null
  // (none, or no code host to ask).
  pullRequest?: (branch: string) => Promise<PullRequest | null>;
  // Makes the upgrade's pull request (self-upgrade.ts); none where it
  // cannot be made (no code host).
  upgrade?: (
    from: string,
    to: string,
    say: (stage: UpgradeStage) => void,
  ) => Promise<PullRequest>;
  // Whether the team lets updates come by themselves: then a newer Kobble
  // is upgraded without a press, and its pull request merged too.
  byItself?: () => boolean;
  // Merges the upgrade's pull request on the code host; none where it
  // cannot be merged (a person merges it).
  merge?: (number: number) => Promise<void>;
  // After Kobble merged its upgrade: the folder takes it at once (the
  // install and the factory starting again on it follow, served.ts).
  onMerged?: () => void;
  onChange: () => void;
};

export class KobbleReleases {
  private newest: string | null = null;
  private pullRequest: ReleaseView["pullRequest"] = null;
  private upgrading: UpgradeStage | null = null;
  private problem: UpgradeProblem | null = null;
  // The versions upgraded by themselves once: a failed one waits for a
  // press instead of being tried every hour.
  private readonly tried = new Set<string>();
  private merging = false;
  private offline = false;
  private checkedAt: string | null = null;
  private timer: NodeJS.Timeout | null = null;

  private readonly options: ReleasesOptions;

  constructor(options: ReleasesOptions) {
    this.options = options;
  }

  view(): ReleaseView {
    return {
      newest: this.newest,
      pullRequest: this.pullRequest,
      upgrading: this.upgrading,
      problem: this.problem,
    };
  }

  // Whether GitHub could not be reached the last time it was asked, and
  // when that was (an ISO time; null before the first look).
  status(): {
    newest: string | null;
    offline: boolean;
    checkedAt: string | null;
  } {
    return {
      newest: this.newest,
      offline: this.offline,
      checkedAt: this.checkedAt,
    };
  }

  async look(): Promise<void> {
    const tags = await this.options.tags();
    const offline = tags === null;
    const newest = tags
      ? newerRelease(tags, this.options.current)
      : this.newest;
    const pullRequest = newest ? await this.findPullRequest(newest) : null;
    const changed =
      newest !== this.newest ||
      offline !== this.offline ||
      JSON.stringify(pullRequest) !== JSON.stringify(this.pullRequest);
    this.newest = newest;
    this.pullRequest = pullRequest;
    this.offline = offline;
    this.checkedAt = new Date().toISOString();
    if (changed) this.options.onChange();
    await this.byItself(newest, pullRequest);
  }

  // Where updates come by themselves: the upgrade made, or its pull request
  // merged (made on another computer, or a merge that failed before).
  private async byItself(
    newest: string | null,
    pullRequest: ReleaseView["pullRequest"],
  ): Promise<void> {
    if (!newest || !(this.options.byItself?.() ?? false)) return;
    if (!pullRequest && !this.tried.has(newest)) this.start();
    else if (pullRequest?.state === "OPEN") await this.mergeByItself();
  }

  // Where updates come by themselves, the upgrade's open pull request is
  // merged without a press: it was made by Kobble, through the project's
  // git hooks (its checks), and needs no judgement. The folder then takes
  // it at once. A refusal (checks the host requires, a clash) is said in
  // the sidebar and tried again at the next look.
  private async mergeByItself(): Promise<void> {
    const { merge, byItself } = this.options;
    const open = this.pullRequest;
    if (!merge || !(byItself?.() ?? false)) return;
    if (this.merging || open?.state !== "OPEN") return;
    this.merging = true;
    try {
      await merge(open.number);
      this.pullRequest = { ...open, state: "MERGED" };
      this.problem = null;
      this.options.onChange();
      this.options.onMerged?.();
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      this.problem = upgradeProblem(
        new Error(`Kobble could not merge its upgrade's pull request: ${why}`),
      );
      this.options.onChange();
    } finally {
      this.merging = false;
    }
  }

  // The owner pressed Upgrade (or Try again, also after a merge that
  // failed). It answers at once; the view follows the upgrade.
  upgrade(): void {
    if (this.pullRequest?.state === "OPEN") void this.mergeByItself();
    else this.start();
  }

  // Makes the newest release's pull request in the background, one at a
  // time; nothing when it is there already.
  private start(): void {
    const { newest, upgrading } = this;
    const { upgrade, current } = this.options;
    if (!newest || upgrading || !upgrade || this.pullRequest) return;
    this.tried.add(newest);
    this.problem = null;
    this.upgrading = "copy";
    this.options.onChange();
    void upgrade(current, newest, (stage) => {
      this.upgrading = stage;
      this.options.onChange();
    }).then(
      (made) => {
        this.upgrading = null;
        this.pullRequest = {
          number: made.number,
          url: made.url,
          state: made.state,
        };
        this.options.onChange();
        return this.mergeByItself();
      },
      (error: unknown) => {
        this.upgrading = null;
        this.problem = upgradeProblem(error);
        this.options.onChange();
      },
    );
  }

  // The upgrade's pull request; the one known before when the code host
  // cannot be asked.
  private async findPullRequest(
    version: string,
  ): Promise<ReleaseView["pullRequest"]> {
    const find = this.options.pullRequest;
    if (!find) return null;
    try {
      const found = await find(upgradeBranch(version));
      return found
        ? { number: found.number, url: found.url, state: found.state }
        : null;
    } catch {
      return this.pullRequest;
    }
  }

  follow(everyMs = 60 * 60_000): () => void {
    void this.look();
    this.timer = setInterval(() => void this.look(), everyMs);
    this.timer.unref();
    return () => {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
    };
  }
}

// The release a project's package.json pin names
// ("github:owner/name#release-0.14.2" → "0.14.2"), or null for any other pin.
export function pinnedRelease(pin: string | null): string | null {
  return pin ? (/#release-(\d+\.\d+\.\d+)$/.exec(pin)?.[1] ?? null) : null;
}
