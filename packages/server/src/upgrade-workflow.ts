// Kobble's upgrade without the factory: a GitHub Actions workflow the core
// owns in every project (written by setup and by every
// `software-factory upgrade`, like lefthook.yml). Once a day, or when
// started by hand, it looks for a Kobble release newer than the one the
// project's package.json pins. When there is one and no pull request for it
// yet (open, merged or closed), it pins it, runs npm install and
// `software-factory upgrade` from the new release, and opens a pull request
// from kobble/upgrade-<version> with what the upgrade said. Nothing on the
// board, no builder, no running factory: once the team merges it, every
// computer's factory takes it with its next update (served.ts).

import { RELEASE_SOURCE } from "@software-factory/core";

export const UPGRADE_WORKFLOW_FILE = ".github/workflows/kobble-upgrade.yml";

// The branch of a version's upgrade, the same for every run: a second run,
// or one after the pull request was closed, finds it and makes no other.
export function upgradeBranch(version: string): string {
  return `kobble/upgrade-${version}`;
}

// How the workflow starts: a file without it is not the core's.
export const UPGRADE_WORKFLOW_START =
  "# Written by the software factory's core";

const REPOSITORY = RELEASE_SOURCE.replace(/^github:/, "");

// GitHub's own expressions, kept out of the template's interpolation.
const TOKEN = "${{ secrets.KOBBLE_UPGRADE_TOKEN || github.token }}";
const HAS_TOKEN = "${{ secrets.KOBBLE_UPGRADE_TOKEN != '' }}";
const BASE = "${{ github.event.repository.default_branch }}";

export const UPGRADE_WORKFLOW = `${UPGRADE_WORKFLOW_START}: \`software-factory upgrade\`
# writes it again, so do not change it here.
#
# Kobble's upgrade, without the factory: once a day (or when started by hand
# under Actions) it looks for a Kobble release newer than the one
# package.json pins. When there is one and no pull request for it yet, it
# pins it, runs \`software-factory upgrade\` from it, and opens a pull request
# from kobble/upgrade-<version> for the team to merge. Every computer's
# factory then takes it with its next update.
#
# With GitHub's own token, the repository's Settings › Actions › General must
# allow GitHub Actions to create pull requests; that pull request starts no
# other workflow, and a change to this file is left for the next upgrade made
# on a computer. A token in the secret KOBBLE_UPGRADE_TOKEN (contents, pull
# requests and workflows: read and write) does all of it.

name: Kobble upgrade

on:
  schedule:
    - cron: "23 5 * * *"
  workflow_dispatch:

permissions:
  contents: write
  pull-requests: write

concurrency:
  group: kobble-upgrade

jobs:
  upgrade:
    runs-on: ubuntu-latest
    env:
      GH_TOKEN: ${TOKEN}
      HAS_TOKEN: ${HAS_TOKEN}
      BASE: ${BASE}
      # The project's git hooks are for people's commits, not this one.
      LEFTHOOK: "0"
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${BASE}
          token: ${TOKEN}
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Look for a newer Kobble
        id: look
        run: |
          current=$(node -e '
            const p = require("./package.json");
            const pin = ["optionalDependencies", "devDependencies", "dependencies"]
              .map((s) => (p[s] || {})["software-factory"]).find(Boolean) || "";
            console.log((/#release-(\\d+\\.\\d+\\.\\d+)$/.exec(pin) || [])[1] || "");
          ')
          if [ -z "$current" ]; then
            echo "package.json pins no Kobble release: nothing to upgrade."
            exit 0
          fi
          newest=$(git ls-remote --tags https://github.com/${REPOSITORY}.git 'release-*' \\
            | sed -E 's#.*refs/tags/release-##; s#\\^\\{\\}$##' | sort -uV | tail -n 1)
          if [ -z "$newest" ] || [ "$newest" = "$current" ] \\
            || [ "$(printf '%s\\n%s\\n' "$current" "$newest" | sort -V | tail -n 1)" != "$newest" ]; then
            echo "Kobble $current is the newest."
            exit 0
          fi
          branch="kobble/upgrade-$newest"
          if [ "$(gh pr list --head "$branch" --state all --json number --jq length)" != "0" ] \\
            || git ls-remote --exit-code --heads origin "$branch" > /dev/null; then
            echo "The upgrade to Kobble $newest already has its branch or pull request."
            exit 0
          fi
          echo "Kobble $newest is out; this project is on $current."
          {
            echo "current=$current"
            echo "newest=$newest"
            echo "branch=$branch"
          } >> "$GITHUB_OUTPUT"
      - name: Upgrade
        if: steps.look.outputs.newest != ''
        env:
          CURRENT: \${{ steps.look.outputs.current }}
          NEWEST: \${{ steps.look.outputs.newest }}
          BRANCH: \${{ steps.look.outputs.branch }}
        run: |
          set -o pipefail
          git switch -c "$BRANCH"
          node -e '
            const fs = require("node:fs");
            const text = fs.readFileSync("package.json", "utf8");
            const indent = (/\\n([ \\t]+)"/.exec(text) || [])[1] || "  ";
            const p = JSON.parse(text);
            const section = ["optionalDependencies", "devDependencies", "dependencies"]
              .find((s) => (p[s] || {})["software-factory"]);
            p[section]["software-factory"] = p[section]["software-factory"]
              .replace(/#release-[\\d.]+$/, "#release-" + process.env.NEWEST);
            fs.writeFileSync("package.json", JSON.stringify(p, null, indent) + "\\n");
          '
          npm install --no-audit --no-fund
          npx --no-install software-factory upgrade | tee "$RUNNER_TEMP/upgrade.txt"
          left_out=""
          if [ "$HAS_TOKEN" != "true" ] && [ -n "$(git status --porcelain -- .github/workflows)" ]; then
            git restore --source=HEAD --staged --worktree -- .github/workflows
            git clean -fdq -- .github/workflows
            left_out="yes"
          fi
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add -A
          git commit -m "Upgrade Kobble to $NEWEST"
          git push origin "$BRANCH"
          {
            echo "Kobble $NEWEST is out; this project's factory was on $CURRENT."
            echo
            echo "What \\\`software-factory upgrade\\\` said:"
            echo
            echo '\`\`\`'
            cat "$RUNNER_TEMP/upgrade.txt"
            echo '\`\`\`'
            echo
            echo "What changed in Kobble: https://github.com/${REPOSITORY}/compare/v$CURRENT...v$NEWEST"
            if [ -n "$left_out" ]; then
              echo
              echo "The new version also changes files in \\\`.github/workflows\\\`, which GitHub's own token cannot push: run \\\`npx software-factory upgrade\\\` on a computer after merging, or set the secret KOBBLE_UPGRADE_TOKEN."
            fi
            echo
            echo "Anything under \\"Needs you\\" is done on this branch before merging. Once merged, every computer's factory takes it with its next update."
          } > "$RUNNER_TEMP/body.md"
          gh pr create --base "$BASE" --head "$BRANCH" \\
            --title "Upgrade Kobble to $NEWEST" --body-file "$RUNNER_TEMP/body.md"
`;
