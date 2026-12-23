# Test gate (default): green after each task, human review per feature

This is the default the delivery skills follow when the project has no test-gate rule of its own.
A project rule (for example `.claude/rules/test-gate.md`) wins over this file; copy this file there
and fill in the project's commands to make it the project's rule.

It applies to every development task (a `dev-plan.md` task, a fix, a refactor). Changes to
documents or agent configuration only skip it.

## The project's commands

The gate is made of the project's own commands. Find them in the project instructions file
(`CLAUDE.md` / `AGENTS.md`), the README, or the package scripts, and ask the owner once when a step
has no command. The full suite, in order (stop at the first failing step, fix, start the list again):

| # | Step | Typical command |
|---|---|---|
| 1 | Start and reset the local services the tests need (database, queues) | project-specific |
| 2 | Lint | `<pm> lint` |
| 3 | Type-check / compile | `<pm> typecheck` |
| 4 | Unit, component and API tests | `<pm> test` |
| 5 | Build | `<pm> build` |
| 6 | End-to-end tests, on the built app | `<pm> test:e2e` |

A project without one of these steps leaves it out; a project with more (a contract suite, a smoke
run) adds them here. A script or loop that runs the steps checks each exit code and stops at the
first failure.

## The flow

1. **Start without a baseline run.** Check the branch and that the tree is clean, then start the
   task. The full suite is not run before a task; the feature gate proves the trunk is green.
2. **Develop** the task (TDD per the skill and `dev-plan.md`). Run only the tests related to the
   change while developing.
3. **Task gate.** When the task is done, commit it, then run every step of the full suite except
   the whole end-to-end run, plus the end-to-end specs the change touches. Run the whole
   end-to-end suite instead when:
   - the change touches shared code (test configuration, build or server scripts, the lock file,
     the database schema);
   - the task is a one-off fix or refactor outside a dev plan (it is reviewed on its own);
   - the task is the plan's automate-tests task (the last one): it owns the feature gate of step 5.

   Everything run must pass, including tests the task did not touch. How to fix a failure:
   - Find the root cause; fix the product or the test, whichever is wrong. Never skip, delete,
     `.only` / `.skip`, loosen an assertion or mark a test as expected-to-fail just to get green.
   - A flaky test counts as failing: fix the flakiness, do not re-run until it passes.
   - Keep the failure's evidence (trace, screenshot, log) before running anything that overwrites
     it, and read it first. A reproduction that passes alone proves load, not the cause.
   - Environment problems (a service down, a port taken, a missing browser) are fixed in the
     environment, not in the code.
   - A failure unrelated to the task is committed on its own (`fix(...)` / `test(...)`).
   - Then run the whole task gate again; a green subset of it is not a green gate.
4. **Move on, review per feature.** Commit, record the task's gate result (which end-to-end specs
   ran, or `full`), and move the task to `review` (never to `done`; only the owner approves). Do
   not stop: carry on with the next task. A task in `review` counts as finished for `depends_on`.
5. **Feature gate and review.** When every task of the `dev-plan.md` is in `review`, run the full
   suite on `HEAD`. This is the first full end-to-end run of the feature, so a regression from an
   earlier task can show up here: find the task that caused it (`git bisect` works when commits are
   small), fix it in its own commit, and run the full suite again. When it is all green, write the
   feature's `retrospective.md` (template: `retrospective.md` beside this file), post the gate
   report below and stop until the owner answers. A one-off task outside a dev plan is reviewed on
   its own, the same way.
6. **Done, handbook, release.** When the owner has approved every task, set the feature to `done`
   in `docs/todo.md` and write its handbook page at once (default: `handbook.md` beside this
   file): the feature is not finished without it. Then, when the project makes releases, follow
   its git rule (default: `git-workflow.md` beside this file) for the release commit and tag.

**Blockers stop the flow at once**, whatever step you are on: a failure that needs a product
decision or whose cause you cannot find, a conflict with the requirements, missing information or
credentials, or an environment problem you cannot fix. Mark the task `blocked` with a
`blocked_reason`, tell the owner what you tried, and wait.

Known findings pinned as expected failures and listed in a test report pass the suite; leave them
unless the task is about that finding.

## Do not run suites side by side

Do not run the unit suites beside an end-to-end run on the same machine. The browsers, servers and
shared database slow the unit tests enough to hit timeouts, and that is an environment problem, not
flakiness to fix in the tests.

## Rule: no approval request without a green full suite

Before posting any request for approval:

1. The tree is clean and every change is committed; note the `HEAD` sha.
2. Every step of the full suite ran on that sha, in this run, and passed: 0 failures, 0 skipped
   steps. Only the known expected failures listed in a test report may fail.
3. Nothing was committed after the run, except the retrospective and other documents that change
   no code. If anything else was, run the whole suite again.
4. The report quotes the real numbers from that run.

If a step fails and cannot be fixed, or cannot run at all, do not send an approval request: send a
blocker instead (`🚧 BLOCKED`, what failed, what was tried).

## Gate report (posted with the feature review request)

```
⏸ HUMAN REVIEW REQUIRED — <feature> v<plan version> (T-001 … T-00N)

Per task: T-XXX <title> — <commits> — task gate green at <sha>, e2e <specs run, or full> (unrelated failures fixed: <what + sha, or none>)
Full suite on HEAD <sha> (clean tree, run at <time>): ALL GREEN
  <step> ✅ or <pass>/<total>, one entry per step of the project's suite
  expected failures: <ids or none>

What changed: <summary per task>
Retrospective (docs/features/<feature>/v<version>/retrospective.md):
  1. <most important lesson>  2. <decision wanted>  3. <risk carried forward>
  actions: <FEAT>-R1 … <FEAT>-Rn, pending your decision
Please check: acceptance criteria, code, security, docs.
Reply "approve" (all tasks), "approve T-XXX" or "reject T-XXX: <notes>",
and "accept <FEAT>-Rn" / "reject <FEAT>-Rn: <reason>" for the retrospective actions.
```

Report real numbers from the runs. If a step could not run, the gate is not green: say which and
why, and treat it as a blocker.
