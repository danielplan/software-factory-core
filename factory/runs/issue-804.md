# Agents can do their everyday steps without being refused

The factory's agents should no longer be stopped at everyday steps inside their own copy. Long waits, sending code out and removing database containers stay refused, and the refusal says what to do instead. No screen of Kobble's page changes.

- [ ] Everyday steps, restarting a product and stopping the agent's own demo go through in a real agent session

  I did not see this. My own trial Claude session was refused by the permission check of the session I ran in, so I didn't try another way round. Bolt reported that these steps ran in a real session. To see it yourself, run one small card and look for refused steps in its Live tab.
- [x] Pauses of up to 10 seconds run, longer ones are refused, also when a loop or a chain adds up to longer

  I tried about 45 commands against the rule, and ran the hook exactly as a session is given it. A refusal says what to do instead. Text that is only written into a file or searched for is not refused.
- [x] Removing database containers by hand is refused

  I found one gap and fixed it: `docker ps -q | xargs docker rm` got through, and would have removed every container, yours included. It is refused now.
- [x] Kobble starts a test database and removes it afterwards

  Tried with real Docker: PostgreSQL, MariaDB, MongoDB and MySQL each started (3 to 50 seconds) and were gone afterwards.
- [x] A database left behind by a crash is removed

  I left one running from a process that ended without cleaning up. The clean-up removed it.
- [ ] Without a test database, the card's page says the database part was not tested

  Not seen on a real card. I read the code: Kobble writes the line itself and a later note by the agent keeps it. It is only added to a page that already has words.

## What to know

- **Refused now that ran before:** commands that start, stop or remove database containers, including `docker rm`, `docker stop`, `docker compose up` or `down`, and `npm run db:start`.
- **A test database needs** Docker and a compose file that names an official PostgreSQL, MySQL, MariaDB or MongoDB image. Otherwise Kobble says it can't tell and starts none.
- **The pause and container rules read the command's text.** A script file that waits or removes a container is not caught. Neither is an unusual spelling such as `docker --context x rm`.
- **Codex sessions** get the test database tool, but not the pause and container rules.
- **Nothing to do for companies** when they upgrade.

I did not try Doodle's prototype copy in a real session, or run a whole card through the factory.
