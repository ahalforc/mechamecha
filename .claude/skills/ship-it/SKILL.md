---
name: ship-it
description: Commit everything in the working tree straight to main, push it to GitHub, then rebuild and restart the Docker Compose stack at once, even if people are in a battle. Use whenever the user says "ship it" or types /ship-it in this repo. Those words are the go-ahead for the commit, the push and the restart. Do not use it when they only ask to commit or push, or only ask to build or run Docker, and never start it on your own judgment.
---

# Ship it

Three steps, no questions in between: commit to `main`, push it, then put that commit live.

The user has already decided that a deploy may interrupt players. Don't look up who is connected, don't wait for a
quiet moment, don't warn first and don't ask for confirmation. Restarting the playground ends the battle in progress,
since it lives in the server's memory. Open pages reconnect by themselves, or show a RELOAD button if `VERSION` in
`packages/playground/src/net/protocol.ts` went up.

## 1. Commit to main

```sh
git status --short --branch
git diff HEAD --stat
```

- Commit directly on `main`: no feature branch, no pull request. If another branch is checked out, `git switch main`
  brings uncommitted changes along. Stop and say so if git refuses, or if that branch has commits `main` lacks, because
  those would silently miss the deploy.
- Take everything, untracked files included: `git add -A`. Docker builds from the working tree and not from the commit,
  so anything left out would be live without being in `main`.
- Read the list of untracked files before adding them. `.gitignore` does not cover `.env` files or keys. If something
  looks like a secret, stop and ask.
- Read enough of the diff to write a true message, in the style of `git log`: a plain imperative subject, then a body
  that says what changed for players and why.
- If there is nothing to commit, go on with `main` as it is.

## 2. Push

```sh
git push origin main
```

- If it is rejected because `origin/main` has newer commits, run `git pull --rebase origin main` and push again. This
  comes before the build so that those commits go live too. If the rebase conflicts, `git rebase --abort`, stop and say
  which files clash.
- Never force-push: it would erase someone else's commits.
- If GitHub can't be reached or refuses the login, deploy anyway and say in the report that the push is still to do.

## 3. Republish

From the root of the repo:

```sh
docker compose up --build -d --wait
```

This builds all images first and then replaces the containers whose image changed, so a failed build leaves the old
version running. `--wait` returns once the health checks pass. The build can take minutes, so give it a long timeout or
run it in the background.

If it fails, read the build output or `docker compose logs --tail 50 <service>`. Report the error, what is still running
(`docker compose ps`) and that the commit is already on `main`, pushed or not. Don't revert or amend it unless asked.

Only touch this project's containers. Other projects run on the same Docker, so no `docker system prune`, no stopping
containers by hand to free a port.

## Report

Keep it to a few lines: the commit's hash and subject, whether it was pushed, which services were replaced, and
whether all are healthy. The playground is at http://localhost:6001.
