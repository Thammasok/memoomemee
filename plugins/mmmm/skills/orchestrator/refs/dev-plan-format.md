# The dev plan: format of `dev-plan.md`

`docs/features/<feature>/v<version>/dev-plan.md` is the one file development runs from. It is
written by the planning skill (`solution-planner`, or `skill-orchestrator` for a larger system)
and edited in place by `orchestrator`. Both routes write this format, so development and review
work the same way after either.

## Front matter and status

Every planning artifact (`requirements.md`, `design.md`, `ux-design.md`, `test-cases.md`,
`dev-plan.md`) carries a `status:` in its front matter, with one vocabulary:

| Value | Meaning | Set by |
|---|---|---|
| `draft` | Being written, or waiting for the owner | The skill that writes the artifact |
| `approved` | The owner approved it at the phase gate | That skill, on the owner's approval and never before |
| `done` | `dev-plan.md` only: every task is `done` and the feature is released | `orchestrator`, at release |

"Approved" anywhere in these skills means `status: approved` in the front matter. A file with any
other value, or with no front matter, is not approved. Development starts only from a plan whose
status is `approved`.

## The document

```markdown
---
version: 1.0
status: draft            # draft -> approved (owner, at the plan's gate) -> done (released)
date: YYYY-MM-DD
requires: design.md
ux-design: ux-design.md  # omit when the feature has no interface
test-cases: test-cases.md  # only when the test cases were designed before the plan
---

# Development Plan: [Feature/Project Name]

## Summary

- **Total tasks** — N
- **Estimated effort** — X days
- **Critical path** — [T-001](#t-001--short-title) → [T-003](#t-003--short-title)

## Tasks

### T-001 — [short title]

```yaml
- title: [short title]
- description: >
  [what needs to be done and why. For frontend tasks, reference the approved
  ux-design.md component specs directly — e.g. "implement per ux-design.md §Screen Name".]
- agent: software-engineer-backend
- depends_on: [T-002]
- status: backlog
- size: S | M | L
```

#### Acceptance criteria

- [ ] [binary, testable criterion]
- [ ] The TC-A / TC-C cases T-002 maps to this task are automated and pass

#### Test cases (TDD contract)

```yaml
unit:
  - id: TC-U-001
    scenario: [behaviour being tested]
    given: [precondition / input state]
    when: [action or function call]
    then: [expected output or side effect]
    test_data:
      input: [concrete value]
      expected: [concrete expected result]
```

**Notes** — [optional context, gotchas, known edge cases]
```

## Rules of the task block

- The heading is `### T-NNN — title`. `orchestrator` finds tasks by it, and its generated slug
  (`#t-001--short-title`) is the link target. No HTML anchors.
- One field per line, `- key: value`, inside the fenced `yaml` block.
- **`agent:` is the name of an installed skill**, exactly as its folder is named:
  `software-engineer-backend`, `rust-backend-engineer`, `web-developer`, `ai-engineer`,
  `devops-engineer`,
  `software-tester-design`, `software-tester-automation`, or the engineering skill the project
  has installed for another stack. Not a role label, and never two skills in one task.
- `depends_on:` lists task ids. A dependency is satisfied when that task is in `review` or `done`.
- `status:` starts as `backlog`. After the plan is approved only `orchestrator` and the skill
  doing the task change it, and it is the only line they edit, apart from the three below.
- Lines that are added later, never by the planner: `blocked_reason:` (with `blocked`),
  `review_notes:` (when the owner rejects), and `friction:` (appended, one per finding).
- Test case ids are unique across the plan. `TC-U` unit (every engineering task), `TC-I`
  integration (the task touches a database or more than one component), `TC-A` API (it adds or
  changes an endpoint), `TC-C` component, `TC-E` end-to-end.

## The two test tasks

A plan written by `solution-planner` has both. A plan written after a separate test-design phase
(`test-cases: test-cases.md` in the front matter) has no design task: its engineering tasks cite
the cases of `test-cases.md` by id and link, and still carry their unit cases under "Test cases
(TDD contract)".

```markdown
### T-002 — Design test cases — [feature]

```yaml
- title: Design test cases — [feature]
- description: >
  Using the software-tester-design skill, produce structured TC-xxx test cases covering
  all test levels: unit boundaries, API (happy path + error paths + auth), frontend
  component, and E2E flows. Output must be in TC-xxx format for software-tester-automation,
  with a table mapping each engineering task's contract id to the TC ids that automate it, and
  naming the engineering task that automates each TC-A / TC-C case.
- agent: software-tester-design
- depends_on: []
- status: backlog
- size: S | M | L
```

#### Acceptance criteria

- [ ] SUT definition documented
- [ ] TC-xxx cases cover happy path, boundaries, error paths, and business rules
- [ ] Each TC includes Level, Input, Expected Output, Preconditions, and Mock needed

**Notes** — Runs first; depends only on requirements and design, not on code. The engineering
tasks that automate its TC-A / TC-C cases depend on it.

### T-00N — Automate tests — [feature]

```yaml
- title: Automate tests — [feature]
- description: >
  Using the software-tester-automation skill, convert the TC-E cases into end-to-end specs;
  the engineering tasks automated the TC-A / TC-C cases. This is the last task of the plan and
  it owns the feature gate: its gate is the full suite of the project's test-gate rule (every
  step, the whole end-to-end run included) on HEAD, not the task gate.
- agent: software-tester-automation
- depends_on: [every engineering task, and the design task when the plan has one]
- status: backlog
- size: S | M | L
```

#### Acceptance criteria

- [ ] All TC-* cases automated and passing
- [ ] Coverage >= [threshold]%
- [ ] `test-report.md` written, with pass/fail per TC id
- [ ] Full suite green on HEAD, unrelated failures included; the run (sha, numbers) is in the report

**Notes** — Do not move this task to `review` while any step of the full suite is red, whoever
caused the failure.
```

## Task statuses

| Status | Set by | Meaning |
|---|---|---|
| `backlog` | planner | Waiting; ready when every `depends_on` task is in `review` or `done` |
| `doing` | `orchestrator` | Assigned; the skill named in `agent:` is building it |
| `test` | the skill doing the task | Committed; that same skill is running the task gate |
| `blocked` | the skill doing the task | Stuck; `blocked_reason` says why; waits for the owner |
| `review` | the skill doing the task | Task gate green; waits for the owner's review of the feature |
| `done` | `orchestrator`, on the owner's `approve` only | Approved |

## The index: `docs/todo.md`

One row per plan, so a session can find every feature without walking `docs/features/`. The skill
that gets a plan approved creates the file when the project has none, and appends the row; it is
edited in place and never regenerated, because a project may keep other sections in it.

```markdown
# Todo

## Features

| Feature | Version | Plan | Status | Gate reached | Updated |
|---|---|---|---|---|---|
| Split bill | v1.0 | [dev-plan.md](features/split-bill/v1.0/dev-plan.md) | todo | Plan approved | YYYY-MM-DD |
```

Status: `todo` (plan approved, no task started) · `doing` (a task has left `backlog`) · `review`
(every task in `review`, gate report posted) · `done` (the owner approved every task, and the handbook describes the
version; after a release, "Gate reached" says `Released as vX.Y.Z`). `orchestrator` updates the row when the feature changes state.

A project without `docs/todo.md` is not broken: list `docs/features/*/v*/dev-plan.md` instead and
read each plan's front matter.
