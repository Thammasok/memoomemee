# Pipeline State Reference

The state of a pipeline is a file: `docs/features/{feature}/{version}/pipeline.md`. It is
written at Step 0, updated in the same turn as every change of state, and read first whenever a
session resumes. The state block shown in a reply is rendered from it.

Two other places hold part of the state, and they win when they disagree with this file:

- each planning artifact's front matter (`status: draft` or `approved`);
- the task statuses in `dev-plan.md`, which `orchestrator` owns during Phases 6 to 8.

## `pipeline.md` template

```markdown
---
feature: {feature}
version: {version}
started: YYYY-MM-DD
updated: YYYY-MM-DD
current: 2.5            # the phase that is active or waiting at its gate
---

# Pipeline: {Project name} · {feature} {version}

## Project register

| | |
|---|---|
| Project | {name} |
| Feature | {what is being built, one sentence} |
| Owner | {who approves the gates} |
| Domain skill | {name, or none: HUMAN-DRIVEN} |
| In scope | {what is in} |
| Out of scope | {what is explicitly excluded} |
| Target delivery | {date, or none} |

The technology is not recorded here: it is `docs/overview/tech-stack.md`, written in Phase 2.

## Phases

| # | Phase | Status | Artifact | Approved | Rev |
|---|---|---|---|---|---|
| 1 | Requirements | approved | [requirements.md](requirements.md) | 2026-01-15 | 3 |
| 2 | System analysis and design | approved | [design.md](design.md) | 2026-01-16 | 1 |
| 2.5 | Domain contracts | in review | docs/contracts/, docs/build/build-order.yaml | | 1 |
| 3 | Test design and test data | not started | test-cases.md | | |
| 4 | Task breakdown | not started | dev-plan.md | | |
| 5 | Build order and contracts | not started | dev-plan.md | | |
| 6 | Engineering | not started | dev-plan.md (task statuses) | | |
| 7 | Test automation | not started | test-report.md | | |
| 8 | Test execution and feature gate | not started | test-report.md, retrospective.md | | |

## Revision history

- Phase 1 rev 2 (2026-01-14): added an availability NFR; removed guest checkout from the MVP
- Phase 1 rev 3 (2026-01-15): split US-003 into two stories. Approved.

## Re-entries

- none
```

## Status values

| In the file | In the state block | Meaning |
|---|---|---|
| `not started` | ⬜ | Nothing written yet |
| `in review` | 🔄 | Phases 1 to 5 and 8: the deliverable is presented and waits for the owner |
| `revising` | 🔁 | The owner gave feedback; the artifact is being changed |
| `approved` | ✅ | The owner approved; for Phases 1 to 5 the artifact says `status: approved` |
| `in progress` | ▶ | Phases 6 and 7 only: tasks are being built; no owner gate |
| `blocked` | 🔴 | Waiting on a re-opened earlier phase, or on a blocked task |
| `skipped` | —— | Out of scope (Phase 2.5 for a single-domain system) |

Phases 6 and 7 have no approval of their own. Phase 6 is `approved` when every engineering task
is in `review`, Phase 7 when the automate-tests task is, and both simply follow `dev-plan.md`.
Phase 8 is `in review` once the gate report is posted and `approved` when the owner has approved
every task.

---

## State transition rules

```
not started
  → in review        when: a planning deliverable is presented to the owner
  → in progress      when: Phase 6 or 7 starts (orchestrator assigns the first task)

in review
  → approved         when: the owner types APPROVE (Phases 1 to 5), or approves every task (Phase 8)
  → revising         when: the owner gives feedback, or rejects a task

revising
  → in review        when: the revised deliverable is presented

approved
  → blocked          when: a defect in a later phase requires re-entry

blocked
  → revising         when: rework begins
```

**Approved phases are not changed** unless the owner re-opens them. If Phase 8 finds a defect
that needs a design change:
1. Identify which phase owns the decision that caused the defect
2. State it: "This requires re-opening Phase N"
3. Get the owner's approval to re-open
4. Set that phase to `blocked`, and every later phase too; add a line under "Re-entries"
5. A change to an approved artifact is a new version folder (`v1.1`): copy what still holds,
   start a new `pipeline.md` there, and re-run from the re-opened phase forward

A code bug that contradicts no approved artifact is not a re-entry: the owning task goes back to
`doing` in the same plan (`references/defect-triage.md`).

---

## Cross-phase dependency log

Which outputs feed which phases:

```
Phase 1   → Phase 2:   requirements.md (stories, NFRs, user flow), story map
Phase 1   → Phase 3:   acceptance criteria per story
Phase 2   → Phase 2.5: bounded contexts, service map, ADRs
Phase 2   → Phase 3:   API contracts, bounded contexts, ADRs
Phase 2   → Phase 4:   service map, docs/overview/tech-stack.md
Phase 2.5 → Phase 4:   domain contracts (implementation.skill per domain), build-order.yaml
Phase 3   → Phase 4:   test-cases.md (each task cites the cases it must make pass)
Phase 4   → Phase 5:   dev-plan.md, draft
Phase 5   → Phase 6:   dev-plan.md, approved (shared contracts, mock strategy, depends_on)
Phase 3   → Phase 7:   the TC-E cases the last task automates
Phase 7   → Phase 8:   the runnable suite and test-report.md
Phase 8   → release:   the owner's approval of every task
```

If a phase's input is not approved, the downstream phase **must not** begin. Show the
dependency as `blocked` in `pipeline.md` and in the state block.
