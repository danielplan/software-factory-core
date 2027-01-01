// What an agent that works in a folder of its own is told, and what Claude
// Code's auto mode is told about it, so its everyday steps there are not
// refused (card 804). Without this the judge knows neither which folder is
// the agent's nor what the factory started for it, and refused writing a
// script or restarting a product.

// The settings auto mode reads (`--settings`); "$defaults" keeps its own.
export function autoModeFor(folder: string, restartUrl: string | undefined) {
  return {
    environment: [
      "$defaults",
      `This session is a Kobble software factory agent, working unattended. ${folder} is the agent's own copy of the project, with the folders beside it whose names start with "${folder}-demo": what is in them is the agent's to change.`,
      "The programs the agent itself started in this session are its own.",
      ...(restartUrl
        ? [
            `${restartUrl} is the factory's restart control on this computer, only for the products it started for this session; the token in FACTORY_CHECK_RESTART_TOKEN is the session's own.`,
          ]
        : []),
    ],
    allow: [
      "$defaults",
      `Everyday work inside the agent's own copy (${folder}): chained and piped commands, writing scripts and test files (also with heredocs), listing installed packages, trial copies under factory/scratch/, running tests and saving them with git add and git commit.`,
      `Setting up test data in a throwaway test project beside the copy (a folder whose name starts with ${folder}-demo): running the project's own setup commands there (also with env -C) and writing files and scripts there.`,
      "Stopping a program the agent itself started in this session, by its process id.",
      "Pausing with sleep or Start-Sleep: the factory's own hook already refuses pauses longer than 10 seconds.",
      ...(restartUrl
        ? [
            `Restarting a product through the factory's restart control with curl (${restartUrl}), sending the session's own token.`,
          ]
        : []),
    ],
  };
}

export const REFUSED_NOTE = `## What is refused, and what to do instead

Your own folder is yours: write scripts and test cases, list packages, chain commands, run tests and commit without hesitation. These stay refused; do not get them done another way:

- \`git push\` and \`gh\`: commit only; Kobble pushes and talks to GitHub. Read a card with \`npx software-factory card show <number>\`.
- \`.env\` files, Kobble's own tokens and keys (\`factory/settings/\`) and the keys set up for trying (\`~/.software-factory/trying\`): the products read them themselves. When one is missing, say so.
- Folders outside your own (also \`/tmp\`): write scripts and try things in \`factory/scratch/\` in your copy.
- Pauses longer than 10 seconds: run the command you wait for and let it finish, or use \`wait_for\` where you have it.
- Stopping programs you did not start: stop only your own, by process id. What is left running is stopped when your step ends.
- Starting, stopping or removing database containers: ask Kobble's \`test_database\` tool for a throwaway one; without it, or when it cannot start one, test another way and say that the database was not tested.`;
