# Agent Protocols

Detailed brief formats and expected response contracts per kind of task.

## Who does a task

The `agent:` line of a task names an installed skill (`refs/dev-plan-format.md` lists them), and
that skill does the whole task: it builds it, commits it, and runs the task gate. Nothing is
handed to a separate tester between `doing` and `review`.

| `agent:` in the plan | Brief to use |
|---|---|
| `software-engineer-backend`, `rust-backend-engineer`, `web-developer`, `ai-engineer`, `devops-engineer`, or another installed engineering skill | Engineering task |
| `software-tester-design` | Test design task |
| `software-tester-automation` (the plan's last task) | Automate-tests task |

When the plan names a skill that is not installed, do not improvise with another one: mark the
task `blocked` with that reason and ask the owner.

**Older plans** may use role labels instead of skill names. Resolve them when assigning, and
write the skill name into the task's `agent:` line:

| Role label | Skill |
|---|---|
| `software-engineer`, backend task (API, DB, ingestion, webhook) | `software-engineer-backend`; `rust-backend-engineer` when the backend is Rust |
| `software-engineer`, UI task (React: Vite SPA, Next.js, React Router / Remix, TanStack Start or Astro) | `web-developer` |
| `software-engineer`, another stack | the engineering skill installed for that stack |
| `software-tester`, writing test code | `software-tester-automation` |
| `reviewer` | The owner. Never a skill, and not a task: review is once per feature |

---

## Engineering task

### Brief Format
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 ENGINEERING TASK — T-XXX  [TDD]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Title: [title]
Size: [S/M/L]

What to implement:
[description — what and why, not how]

Technical context:
- Stack: [from design.md]
- Relevant component: [component name from design.md]
- Data model changes: [migrations needed, if any]
- API contract: [endpoint spec if applicable]

Acceptance Criteria:
- [ ] [binary criterion]

━━ TDD: Write tests first, then make them pass ━━

Unit Tests:
  TC-U-001 | [scenario]
    Given : [precondition]
    When  : [action]
    Then  : [expected output]
    Data  : input=[value] expected=[value]

  TC-U-002 | [edge case scenario]
    Given : [precondition]
    When  : [action]
    Then  : [expected error or boundary behaviour]
    Data  : input=[value] expected=[error type]

Integration Tests:
  TC-I-001 | [scenario]
    Given : [system state / mocked deps]
    When  : [trigger]
    Then  : [system-level outcome]
    Data  : input=[object] expected=[db state or event]

API Tests:
  TC-A-001 | [happy path scenario]
    [METHOD] [path]
    Headers : [auth header if required]
    Body    : [request JSON]
    Expect  : [status] + [response shape]

  TC-A-002 | [error path scenario]
    [METHOD] [path]
    Body    : [invalid or missing fields]
    Expect  : [error status] + [error message]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Completed dependencies summary:
- T-001: [what was built, key interfaces to use]

Test gate (the project's test-gate rule, or refs/test-gate.md):
  0. Start on a clean tree. No full-suite run before the task.

TDD workflow:
  1. Read all TC-* above before writing any code
  2. Write test stubs for each TC-*
  3. Run tests → confirm they all FAIL (red)
  4. Implement code to make tests pass (green)
  5. Refactor if needed, ensure tests still pass
  6. Run the task gate: every step of the full suite but the whole end-to-end run,
     then the end-to-end specs the change touches (the whole suite when shared code changed);
     fix at the cause and re-run the whole task gate until all green

Response when done:
  "T-XXX done: [one-line summary] | tests: [pass count]/[total] passing | task gate: green at <sha>, e2e <specs or full>"
Response if blocked:
  "T-XXX blocked: [specific reason — missing info, credential, unclear requirement]"
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### Expected Completions
- All TC-* test cases written and passing
- No broken existing tests: the task gate is green, tests the task did not touch included
- Self-review against acceptance criteria completed
- Test results summary included in done report

---

## Test design task

The plan's `software-tester-design` task. It depends only on the requirements and the design,
so it is ready first.

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 TEST DESIGN TASK — T-XXX
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Title: [title]

Design the test cases for: [feature]
Read: requirements.md, design.md, ux-design.md (when there is one), and the unit cases
already in dev-plan.md (their ids are taken; do not reuse them)

Write: docs/features/<feature>/v<version>/test-cases.md
- TC-A (API), TC-C (component) and TC-E (end-to-end) cases, each with level, preconditions,
  concrete input and expected result
- a table that maps each engineering task's contract ids to the cases that automate them, and
  names the engineering task that automates each TC-A / TC-C case

This task changes documents only, so it has no test gate.

Response when done:
  "T-XXX done: [n] cases written | every acceptance criterion of requirements.md has a case"
Response if blocked:
  "T-XXX blocked: [requirement that cannot be tested as written]"
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## Automate-tests task

The plan's last task, owned by `software-tester-automation`. Its gate is the full suite, so it
is also the feature gate's first run.

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 AUTOMATE-TESTS TASK — T-XXX
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Title: [title]

Automate: the TC-E cases of test-cases.md, and any TC-A / TC-C case the mapping table shows
no engineering task has automated
Built by the earlier tasks:
- T-001: [what was built, how to reach it in a test]

Write: the specs, and docs/features/<feature>/v<version>/test-report.md with pass/fail per
TC id and the numbers of the full-suite run

Gate: the FULL suite of the test-gate rule on HEAD (every step, the whole end-to-end run),
not the task gate. A failure caused by an earlier task is fixed at its cause, in its own
commit, and the whole suite runs again.

Response when done:
  "T-XXX done: [n]/[n] cases automated | full suite green at <sha> | report: test-report.md"
Response if a product bug is found:
  "T-XXX fail: [TC-id] — [what failed and why] | caused by T-YYY"
Response if blocked:
  "T-XXX blocked: [reason]"
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### Expected Completions
- Every case of `test-cases.md` has an automated test that carries its id, or a line in the
  report that says why it is not automated
- Full suite green on `HEAD`, the run's sha and numbers in the report

---

## reviewer (Human)

### Review Prompt Format
```
⏸ HUMAN REVIEW REQUIRED — <feature> v<plan version> (T-001 … T-00N)

[one review per feature, when every task is in `review`]

What was done:
[Summary of implementation]

Gate report:
[Per-task gate results and the full suite on HEAD, format in the test-gate rule]

Please verify:
- [ ] Code is readable and follows project conventions
- [ ] Acceptance criteria are genuinely met (not just technically passing)
- [ ] No security concerns introduced
- [ ] No performance regressions
- [ ] Documentation updated if needed

Commands:
  approve                → every task in review is done; release
  approve T-XXX          → mark that task done
  reject T-XXX: [notes]  → send back for rework with notes
```

### What Orchestrator Does with Response

**approve / approve T-XXX:**
- Status → `done` in `dev-plan.md` (the one `status:` line of each task)
- Nothing is unblocked by this: dependents were already free when the task reached `review`
- When it was the plan's last task, release (`SKILL.md`, Step 7)

**reject T-XXX: [notes]:**
- Add `review_notes` field to task
- Status → `doing`
- Re-issue the task's brief with review notes prepended; when the task is back in `review`,
  the feature gate runs again:
  ```
  ⚠️ REWORK REQUIRED
  Review feedback: [notes]
  [original brief below]
  ```

---

## Blocked Task Escalation

When a task has been `blocked` for more than the session (human hasn't responded):

1. Re-surface in every dashboard with `⚠️ ACTION NEEDED`
2. Include the `blocked_reason` prominently
3. Suggest possible resolutions if inferrable:
   - Missing credentials → "Check with DevOps / env config"
   - Unclear requirement → "Decide it here, or return to planning for a new plan version"
   - External dependency → "Track in blockers log"

Never auto-unblock or skip a blocked task.
