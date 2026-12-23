# Git workflow (default)

This is the default the delivery skills follow when the project has no git rule of its own. A
project rule (for example `.claude/rules/git.md`) wins over this file. Branching model, who may
push and who may deploy differ between teams: when the project says nothing, ask the owner once
and record the answer in the project's rule.

## Commits

- Small commits that keep the trunk working: each commit builds, lints, type-checks and passes the
  tests it touches. Do not commit a half-done step.
- One logical change per commit, written as a Conventional Commit
  (`<type>(<scope>): <description>`; types `feat`, `fix`, `docs`, `refactor`, `perf`, `test`,
  `build`, `ci`, `chore`, `revert`; imperative, lowercase start, no trailing period, header at most
  72 characters; the body explains why).
- A fix for a failure unrelated to the task goes in its own commit.
- Commit by naming paths when other work waits in the tree; never sweep everything in.
- **A feature plan is one commit, made when planning is complete.** While a plan in
  `docs/features/<feature>/v<version>/` is being written, a phase gate saves its file but does not
  commit it. When the owner has approved the last phase, commit the plan files together as
  `docs(<feature>): add approved v<version> plan`. Development starts after that commit.
- Unfinished features hide behind a flag or stay unreachable from the UI.

## Branches, pushing and deploying

- Follow the project's branching model. With no rule: work where the owner works (the trunk, or
  the branch they opened), keep history linear, never force-push a shared branch.
- Push, open a pull request or deploy only when the project's rule or the owner says so.

## Version tags

A version tag marks a finished feature plan (every task of its `dev-plan.md` is `done`, each
approved by the owner), not a single task.

1. Verify on a clean tree that lint, type-check and the tests pass. No tag on a red run.
2. Release commit `chore(release): vX.Y.Z` (the version in the package manifests, the plan's
   `status: done`), then an annotated tag on it:
   `git tag -a vX.Y.Z -m "vX.Y.Z: <feature> (docs/features/<feature>/v<plan-version>)"`.
3. Tell the owner the tag, the commit and a one-line summary.
4. Handbook: add the tag to it (the release row, and the `tag` of the feature's version), in a
   `docs(handbook): record release vX.Y.Z` commit. The page itself was written when the feature
   became `done`, before any release (`handbook.md` beside this file).

SemVer: each finished feature plan is a MINOR bump; a fix to an already-tagged feature that adds no
behaviour is a PATCH; a MAJOR (and `v1.0.0`) is the owner's call. The tag version is the product
version and is independent of the plan folder version. Never move or delete a pushed tag without
the owner's say-so. Whether the agent tags without asking is the project's rule; with no rule, ask.
