---
name: improve
description: >
  Entry point for improving the delivery process itself after a feature: lists the retrospective
  actions that wait for the owner, applies the ones the owner accepted, or starts a review of the
  process across features. Use when the user says "improve the process", "what is pending from
  the retrospectives", "accept AI-R3", "reject AI-R3: reason", "apply the accepted actions", or
  "review the process". It hands over to process-improver. Not for improving product code, a
  query or a design: that is a development task.
---

# Improve

The entry point for the loop that runs beside the three states: each feature's retrospective
proposes actions, the owner decides, and accepted actions change a skill, a rule or a document.
This skill finds what is waiting and hands over to `process-improver`, which does the work. It
adds no steps of its own, and `process-improver` can still be called directly.

## 1. Read the open list

Read `docs/overview/retrospectives.md`. If the project has none, no feature has reached its
feature gate yet: say so and stop. Nothing is improved without a retrospective as evidence.

## 2. Choose the mode

| The owner | Hand over to `process-improver` in |
|---|---|
| Names actions: `accept <ID>`, `reject <ID>: <reason>`, "apply the accepted actions" | Apply mode |
| Asks how the process is doing, which actions worked, or a third feature gate has passed since the last file in `docs/overview/process-reviews/` | Review mode |
| Asks what is waiting, or says only "improve" | Print the rows with status `pending` or `accepted`, each with its one-line action, and ask which to accept or reject. Change nothing. |

## 3. Hand over

Load `process-improver` (in Claude Code with the Skill tool; in other agents open
`../process-improver/SKILL.md`) and follow the mode chosen. Two limits come with it and are worth
saying before the owner decides: an action whose target is code becomes a development task, not an
edit; and an action aimed at an installed skill is applied as a project rule that overrides it.

Never accept an action on the owner's behalf, and never apply one that is still `pending`.
