# An agent can wait for an app to reload, and see what the app wrote

**What is different**

- An agent can pause for up to 30 seconds without naming what it waits for. A longer pause is cut to 30. A typed `sleep` is still refused.
- An agent waiting for an app where nothing is running is told after 1 minute that it may still be starting. An app that is only slow to answer is still waited for.
- An agent can read at any time the last lines of the apps the factory started for its step. The same lines come with a wait that gives up.

There is no screen to look at: these are tools only the agents use. A company has nothing to do.

**What I tried**

I called the tools the way an agent does, with a small app of my own that the real launcher started. It printed 25 lines and began to answer after 4 seconds.

- [x] A short pause works, and one asked for 45 seconds ends after 30
- [x] A wait on the starting app came back as soon as it answered (3 seconds)
- [x] With the app stopped, a wait asked for 300 seconds ended after 60

  It said "Nothing is running there yet, it may still be starting", with the app's last lines.

- [x] The app's lines can be read while it runs and after it stopped
- [x] A pause mixed with half a request (a card without its column) is refused
- [x] An app that cuts the connection is not reported as missing (automated test)
- [x] The tests for the step tools, the copy's apps and restarting pass
- [ ] A real agent session picks up and uses the new tools

  I made a small card in the demo project (#921, "Add a line under the shop's heading") and let its builder take it. Claude could not be reached from this copy, and the card was still waiting after 8 minutes, so I switched the builder off. You can see it on the next card after the merge: when the agent changes something in a running app, it should pause with `wait_for` and have no refused command.

**To know**

- An app that wrote more than 15 lines is shown shortened: 5 lines, a "…", then the last 10, all from the last 40 the factory keeps. The first 5 are not the app's start-up once it has written more than 40.
- A restarted app shows only what it wrote since the restart.
- Apps the factory did not start have no lines.
- This copy has no `packages/server/.env` or `packages/dashboard/.env`; nothing needed them. An example settings file for each product would help.
