# Task Breakdown Reference (Phase 4)

Phase 4 turns the approved design into the tasks of
`docs/features/{feature}/{version}/dev-plan.md`. The format of that file (front matter, the
`### T-NNN — title` task block, the TDD contract, the statuses) is in
`../orchestrator/refs/dev-plan-format.md`. Read it before writing: `orchestrator` edits the plan
in place and cannot run a plan in another shape.

What is different from a plan written by `solution-planner`: the test cases already exist
(`test-cases.md`, Phase 3), so the plan has **no test-design task**. Its front matter names
`test-cases: test-cases.md`, and every engineering task cites the cases it must make pass.

## Task types, and the skill that builds each

The type decides the `agent:` of the task and what "done" means for it. Write the skill name in
`agent:`; the type goes in the task's title or description, not in a field of its own.

| Type | Produces | `agent:` | Done when |
|---|---|---|---|
| `infra` | CI configuration, containers, environments | `devops-engineer` | The pipeline runs green from a clean checkout |
| `config` | Feature flags, environment variables, secrets wiring | `devops-engineer` | Documented and applied; no secret in the repository |
| `schema` | Database schema, migrations, shared types | `software-engineer-backend` | The migration runs; types compile |
| `domain` | Pure business logic, state machines | `software-engineer-backend` | Its unit cases are green |
| `api` | Endpoints, validation, authorization | `software-engineer-backend` | Its API cases are green |
| `ui` | Components, routes, forms | `web-developer` | Its component cases are green |
| `ai` | Prompts, retrieval, agent loops, the eval harness | `ai-engineer` | The eval meets the threshold in `design.md` |
| `test` | The end-to-end specs and the report (one task, the last) | `software-tester-automation` | The full suite is green on `HEAD` |

`software-engineer-backend` in this table stands for the project's backend skill: on a Rust backend
(`implementation.stack: rust`) write `rust-backend-engineer` instead.

When a domain contract names another skill in `implementation.skill`, that skill is the
`agent:` of the domain's tasks. Library and tool names are not chosen here: a task names
technologies from `docs/overview/tech-stack.md` only.

## How to derive the tasks

1. **Per bounded context or service**, walk its stories in `requirements.md` and its part of
   `design.md` (and its contract in `docs/contracts/`): list what has to exist.
2. **Split at the skill boundary.** A task that touches both the server and the web client is
   two tasks. So is "design the retrieval and stand up the vector database".
3. **Size each task** XS, S, M or L (`L` is one to two days). Split anything larger.
4. **Attach the tests.** In each engineering task:
   - write its unit cases under "Test cases (TDD contract)" with ids in the plan's own `TC-U`
     range;
   - cite the `test-cases.md` cases (API, component, integration) the task automates, by id and
     link, and add "the cited cases are automated and pass" to its acceptance criteria.
   Every TC-A and TC-C case of `test-cases.md` is cited by exactly one engineering task. The
   TC-E cases belong to the last task.
5. **Set `depends_on`** from what each task needs to exist first. Phase 5 checks it against
   the build order.
6. **Add the last task**, "Automate tests", owned by `software-tester-automation`, depending
   on every other task. It owns the feature gate.

## Order

There are no sprints in the plan: order comes from `depends_on`, and tasks are built one at a
time. Group the task list in the file in tiers so a reader sees the shape:

- **Foundations first.** Infrastructure, schema, shared types and the API contract types. No
  feature code. Everything else depends on these.
- **Domain and API.** Business logic with its unit cases, then the endpoints.
- **UI.** Can start once the contract types exist, against mocks (Phase 5), and connects to the
  real API at the integration checkpoint.
- **Hardening** is not a tier of loose tasks: performance and security cases are test cases of
  Phase 3, automated by the task that owns the code or by the last task.

## Example (order feature, abridged)

```markdown
### T-001 — Set up the workspace and the CI pipeline

```yaml
- title: Set up the workspace and the CI pipeline
- description: >
  Foundation. Monorepo workspace with the api and web applications, the test database
  container, and a CI pipeline that runs lint, type-check, tests and build.
- agent: devops-engineer
- depends_on: []
- status: backlog
- size: M
```

### T-003 — Order state machine

```yaml
- title: Order state machine
- description: >
  Domain logic for the order lifecycle (design.md §Order). Pure functions, no I/O.
  Stories: US-002, US-003.
- agent: software-engineer-backend
- depends_on: [T-002]
- status: backlog
- size: M
```

#### Acceptance criteria

- [ ] Every transition in design.md §Order is implemented; an invalid one is rejected
- [ ] The cited cases are automated and pass

#### Test cases (TDD contract)

Cited from test-cases.md: [TC-I-001](test-cases.md#tc-i-001), [TC-I-002](test-cases.md#tc-i-002)

```yaml
unit:
  - id: TC-U-001
    scenario: a paid order can be shipped
    given: an order in state paid
    when: transition(order, "ship")
    then: the state is shipped
    test_data:
      input: { state: paid, event: ship }
      expected: { state: shipped }
```
```

Remaining tasks, one line each, to show the shape:

```
T-002  Orders schema and migration            software-engineer-backend  depends: T-001
T-004  POST /api/orders                       software-engineer-backend  depends: T-003
T-005  Mock handlers for the orders contract  web-developer              depends: T-002
T-006  Checkout form                          web-developer              depends: T-005
T-007  Connect the checkout form to the API   web-developer              depends: T-004, T-006
T-008  Automate tests — orders                software-tester-automation depends: T-001 … T-007
```

## Check before presenting (Gate 4)

1. No circular dependencies.
2. No UI task depends on an API task directly; it depends on the mock task, and the "connect"
   task depends on both.
3. Every case of `test-cases.md` is cited by a task; none is cited twice.
4. Foundation tasks depend on no feature task.
5. The critical path is written in the plan's summary: the longest chain to the last task, with
   its total size.
6. Every `agent:` is a skill that is installed. A stack with no installed skill is raised with
   the owner, not given to the nearest one.
