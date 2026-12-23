---
name: review
description: >
  Entry point for the review state of a feature, the owner's review once every task of a dev
  plan is finished: runs the feature gate, presents the gate report and retrospective, and
  records the owner's approve or reject for each task. Use when the user says "review the
  feature", "run the feature gate", "is the feature ready", "approve T-003", "reject T-003:
  reason", or "release the feature". It hands over to orchestrator. Not a code review of a diff
  or a pull request, and not for a single task that is still in development (use develop).
---

# Review

The entry point for the last of three states: `planning` → `develop` → **review**. One review
per feature, by the owner, on a feature whose full suite is green. This skill checks that the
feature is ready and hands over to `orchestrator`, which owns the gate. It adds no steps of its
own, and `orchestrator` can still be called directly.

This is not a review of code line by line. It is the owner's decision on a finished feature, made
from evidence: the gate result, the test report, and the retrospective.

## 1. Find the plan

Read `docs/todo.md` (or list `docs/features/*/v*/dev-plan.md` when the project has none) and the
feature's `dev-plan.md`. List its tasks by status.

## 2. Check that the feature is ready

| State of the plan | What to do |
|---|---|
| A task is in `backlog`, `doing`, `test` or `blocked` | Not ready. Name those tasks and point to `develop`. Do not run the feature gate on an unfinished feature. |
| Every task is in `review` | Ready: hand over for the feature gate (step 3) |
| The gate report was already posted and the owner is answering it | Hand over the owner's answer (step 4) |
| Every task is `done` | Already reviewed. Say which release it went into. |

## 3. Feature gate

Load `orchestrator` (in Claude Code with the Skill tool; in other agents open
`../orchestrator/SKILL.md`) and follow its feature gate and retrospective steps: the full suite
on `HEAD`, every step, the whole end-to-end run included; the feature's `retrospective.md`; then
the gate report in the format of the project's test-gate rule. A failure is fixed at its cause in
its own commit and the whole suite runs again. A red gate is never presented for review.

Then stop. The owner decides; nothing here approves on their behalf.

## 4. The owner's answer

Pass the answer to `orchestrator` exactly as given:

| Answer | Effect |
|---|---|
| `approve` (every task) or `approve T-XXX` | The task moves from `review` to `done`. When it was the last task of the plan, `orchestrator` sets the feature to `done`, writes its handbook page, then releases when the project's git rule has releases. |
| `reject T-XXX: <notes>` | The task returns to `doing` with the notes. Say that the feature is back in development (`develop`) and will need the feature gate again. |
| `accept <FEAT>-Rn` / `reject <FEAT>-Rn: <reason>` | A decision on a retrospective action: this belongs to `improve`. |
