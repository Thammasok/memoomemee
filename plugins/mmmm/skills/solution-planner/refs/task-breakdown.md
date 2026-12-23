# Task Breakdown Guide

## WBS (Work Breakdown Structure) Approach

Break work top-down:
```
Feature
├── Setup & Infrastructure (if Greenfield)
├── Data Layer (migrations, models, repositories)
├── Business Logic (services, domain logic)
├── API Layer (endpoints, validation, serialization)
├── Frontend / UI (if applicable)
├── Integration (connect to external services)
└── Testing (one design task first, one automate-tests task last; unit, integration and
    API tests are written inside the engineering task they belong to)
```

---

## Task Sizing Guide

| Size | Effort | Rule of Thumb |
|---|---|---|
| XS | < 1 hour | Config change, env var, trivial fix |
| S | 1–3 hours | Single endpoint, single model, simple component |
| M | 3–8 hours | Feature slice (model + service + API) |
| L | 1–2 days | Complex feature, multiple integrations |
| XL | > 2 days | Must be broken down further — don't ship as one task |

**Rule:** If a task is XL, split it. No task assigned to an agent should exceed L.

---

## Task Writing Rules

### Good Task Checklist
- [ ] Title is a verb phrase: "Create user authentication endpoint" not "Auth"
- [ ] Description explains WHAT and WHY, not HOW (agent decides how)
- [ ] Acceptance criteria are binary (pass/fail, not subjective)
- [ ] Dependencies are explicit task IDs
- [ ] `agent:` names one installed skill (see the table below), not a role
- [ ] No task blocks itself (circular dependencies checked)

### Acceptance Criteria Writing
Each criterion should be independently verifiable:

✅ Good:
- "Returns 401 when no Bearer token is provided"
- "Response time < 200ms for GET /users under 50 concurrent requests"
- "All unit tests pass with >80% coverage on the service layer"

❌ Bad:
- "Works correctly"
- "Looks good"
- "Performance is acceptable"

---

## Agent Assignment Guide

`agent:` is the name of the skill that does the task, exactly as it is installed. The full table
of when to assign each one is in `SKILL.md`, Phase 4.

| `agent:` | Assign when |
|---|---|
| `software-engineer-backend` | Server-side code: models, services, APIs, migrations |
| `rust-backend-engineer` | The same server-side code when the backend is Rust |
| `web-developer` | The React web app: routes, views, components |
| `ai-engineer` | Prompts, retrieval, agent loops, evals |
| `devops-engineer` | Containers, CI/CD, infrastructure |
| `software-tester-design` | The plan's one test-design task (first) |
| `software-tester-automation` | The plan's one automate-tests task (last; owns the feature gate) |

**Tests are part of the task.** An engineering task writes and passes its own unit, integration
and API tests (its TDD contract) and runs its task gate. Do not add a tester task per
implementation task.

**No review tasks.** The owner reviews once per feature, at the feature gate, not per task. When
a change is risky enough to need the owner's eyes before more is built on it (authentication, a
production schema change, a payment integration), say so in the task's notes and put it early in
the plan; if it needs a decision before it can be built, that decision belongs in `design.md`.

---

## Dependency Rules

- A task can start when all its `depends_on` tasks are in `review` or `done`
- Orchestrator enforces this — do not mark dependencies manually
- A task can depend on multiple tasks: `depends_on: [T-001, T-003]`
- Avoid long chains — aim for parallel paths where possible

## Critical Path Identification

List the longest dependency chain — this is the minimum delivery time.
Example:
```
T-001 (DB migration) → T-003 (User service) → T-007 (Auth API) → T-012 (E2E test)
= 4 sequential tasks = ~2 days minimum
```

Tasks share one working tree, so they are built one at a time: put the critical path first.

---

## Task Template

The task block, the TDD contract and the two test tasks are specified in
`../orchestrator/refs/dev-plan-format.md`. Write every task in that format: describe what
and why (with the component, endpoint and data-model change from `design.md`), not how.
