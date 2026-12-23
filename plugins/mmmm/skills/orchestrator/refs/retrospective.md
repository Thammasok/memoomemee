---
name: retrospective
description: Evidence-based feature retrospective template; agents propose actions aimed at skills, rules and docs, the owner accepts or rejects each. Use at the feature gate.
---

# Retrospective template

Copy to `docs/features/<feature>/v<version>/retrospective.md` at the feature gate, before the gate
report is posted (the project's test-gate rule, or `test-gate.md` beside this file).

Rules:

- **Evidence or it goes.** Every fact, feedback item and action cites a commit sha, a test id, a task
  id or a file. "Communicate better" with no evidence is cut.
- **Inputs:** the `friction:` lines of each task in `dev-plan.md`, `git log` of the feature's commits
  (fix commits, follow-up commits, commits after a task went to review), the test report (findings,
  not automated, gate risks), owner rejections and decisions, `docs/overview/performance-baseline.md`.
- **Agents propose, the owner decides.** No skill, rule, the project instructions file (`CLAUDE.md` / `AGENTS.md`) or budget is changed by the
  retrospective itself. Accepted actions are applied in their own commits, which cite the action id.
- **Never an action that loosens the gate** (lower a bar, skip a test, widen a budget). A budget
  question goes to the owner as a decision, not as an action.
- **At most 5 actions**, each aimed at the file that prevents the problem next time. Prefer moving
  detail out of the project instructions file (`CLAUDE.md` / `AGENTS.md`) into a skill or a doc over adding lines to it.
- **Each action has a `Verify by`:** a yes/no check the next feature's evidence can answer (for
  example "no `fix` commit that only repairs lint"). The `process-improver` review reads it.
- **Check the last actions first:** for each line under "To verify" in `docs/overview/retrospectives.md`,
  note in Facts whether this feature shows it worked or the problem came back; then remove the line
  and write the answer in `docs/overview/retrospectives-archive.md`. Only the open list is read here;
  the archive holds the closed actions.
- No blame: the agents are roles of the same workflow; the fix is always an artifact.

---

```markdown
---
feature: <feature> v<version>
tag: <FEAT>            # the prefix of this feature's action ids
date: YYYY-MM-DD
head: <sha the retrospective was written at>
status: proposed        # proposed -> decided (when the owner has answered every action)
---

# Retrospective: <Feature> v<version>

## Facts

| Item | Value | Evidence |
|---|---|---|
| Tasks / planned effort / elapsed | 7 / 6 days / 26 h | dev-plan.md, first and last commit |
| Blocked tasks | none, or T-XXX: reason | dev-plan.md |
| Owner rejections | none, or T-XXX: notes | review_notes |
| Fix commits inside the feature | n (what) | shas |
| Work outside the plan | budget raise, other features' tests changed | shas |
| Feature gate runs until green | n (what failed each time) | gate report |
| Flaky tests found / fixed | ids | shas |
| Findings pinned / not automated / not verified | ids | test-report.md |
| Performance | figures added to the baseline, headroom | performance-baseline.md |

## What worked

- <practice that saved time or caught a problem early, with evidence>

## Feedback between roles

Each line: what the receiving role should do differently, and the evidence.

| From -> to | Feedback | Evidence |
|---|---|---|
| tester -> planner | | |
| developer -> planner / designer | | |
| tester -> developer | | |
| gate -> everyone | | |

## Proposed actions

| Id | Action | Target file | Evidence | Verify by | Owner decision |
|---|---|---|---|---|---|
| <FEAT>-R1 | | | | <what the next feature shows if this worked> | pending |

## For the owner (also quoted in the gate report)

1. <one line: the most important lesson>
2. <one line: decision wanted>
3. <one line: risk carried forward>
```

---

# The open list: `docs/overview/retrospectives.md`

One file for the whole project, kept short because every feature gate reads it. The feature
gate creates it from this template when the project has none, and adds one row per proposed
action. `process-improver` is the only skill that moves a row out of "Open".

```markdown
---
title: Retrospective actions
updated: YYYY-MM-DD
---

# Retrospective actions

## Open

Status: `pending` (waiting for the owner) · `accepted` (the owner said yes; not applied yet).

| Id | Action | Target file | From | Status |
|---|---|---|---|---|
| SPLIT-R1 | <one line> | <file> | [split-bill v1.0](../features/split-bill/v1.0/retrospective.md) | pending |

## To verify

Applied actions that no later feature has proved yet. The next retrospective answers each one.

| Id | Verify by | Applied in |
|---|---|---|
| SPLIT-R1 | <yes/no check> | <sha> |

## Recurring themes

Written by the process review. A cause seen in two or more features.

| Cause | Features | Evidence | Cause-level fix |
|---|---|---|---|
```

Closed actions live in `docs/overview/retrospectives-archive.md`, one table with the same first
four columns plus `Decision` (`done (<sha>)` or `rejected (<reason>, owner YYYY-MM-DD)`) and
`Result` (`not yet verified`, `worked`, `came back`, each with its evidence).

`<FEAT>` in an action id is a short upper-case tag for the feature (`SPLIT` for `split-bill`),
chosen at its first retrospective and written in that retrospective's front matter as `tag:`.
