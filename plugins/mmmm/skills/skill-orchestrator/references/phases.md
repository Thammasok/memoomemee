# Phases Reference

Each phase section defines: objective, specialist skill, inputs required, process steps,
deliverable format, and a checklist. For Phases 1 to 5 the checklist is a gate the owner
approves before the next phase begins. For Phases 6 and 7 it is what the task gates and this
skill verify, with no stop for the owner. Phase 8 ends with the feature gate, the owner's one
review of the built feature.

The deliverable formats below show the content each artifact must hold. The file it goes in,
and its front matter, are in `SKILL.md` ("Project file structure").

---

## Phase 1 — Requirements Gathering

**Objective:** Capture and baseline what needs to be built — no architecture, no code.

**Skill:** `requirements-engineering`

**Inputs:** User's initial description of what they want to build.

**Process:**
1. Run the Story Mapping session (Step 0 of requirements-engineering):
   - Identify user activities (backbone)
   - Decompose into tasks (walking skeleton)
   - Slice into releases (MVP line)
2. For each story in the MVP slice, write:
   - User story card (As a / I want / So that)
   - Acceptance criteria (Given / When / Then)
   - Explicit out-of-scope exclusions
3. Document NFRs: performance thresholds, availability, security, compliance.
4. Produce a User Flow for the primary business journey.

**Deliverable format:**
```markdown
## Phase 1 Deliverable — Requirements Baseline

### Story Map (MVP slice)
[backbone → walking skeleton table]

### User Stories — Release 1
#### US-001: [Title]
As a [role], I want [goal], so that [value].
Acceptance Criteria:
  ✓ Given … When … Then …
  ✗ Out of scope: …

### Non-Functional Requirements
| ID     | Category     | Requirement                                  |
|--------|--------------|----------------------------------------------|
| NFR-01 | Performance  | p95 response ≤ 500ms under 100 concurrent    |

### Primary User Flow
[table: Step | Actor | Action | Response | Decision | Notes]

### Open Questions
- [ ] …
```

**Gate 1 checklist:**
- [ ] All MVP stories have acceptance criteria with Given/When/Then
- [ ] Out-of-scope items explicitly named per story
- [ ] NFRs have measurable thresholds (no "must be fast")
- [ ] Primary user flow covers happy path + 2 exception paths
- [ ] No architectural decisions embedded in requirements
- [ ] Open questions captured
- [ ] Human has read and agrees the scope is correct

---

## Phase 2 — System Analysis & Design

**Objective:** Translate requirements into a concrete system design with documented decisions.

**Skill:** `solution-architecture`

**Inputs:** Approved Phase 1 deliverable (story map, stories, NFRs, user flow).

**Process:**
1. Extract quality attributes from NFRs → feed into architecture selection.
2. Identify bounded contexts from the story map activities.
3. Select architecture style (monolith vs microservices vs event-driven) with justification.
4. Map bounded contexts to services / modules.
5. Define API contracts (endpoint shapes, event schemas).
6. Produce ADRs for every significant decision.
7. Produce a service map.

**Deliverable format:**
```markdown
## Phase 2 Deliverable — System Design

### Architecture Style
[chosen style + one-paragraph justification referencing NFRs]

### Bounded Contexts
| Context | Responsibilities | Owns |
|---------|-----------------|------|

### Service / Module Map
[Service A] --sync REST--> [Service B]
[Service A] --async event--> [Event Bus] --> [Service C]

### API Contracts (summary)
| Endpoint                | Method | Request shape   | Response shape  | Auth |
|-------------------------|--------|-----------------|-----------------|------|
| /api/orders             | POST   | {items[]}       | {orderId,total} | JWT  |

### Event Schemas (if event-driven)
| Event              | Producer    | Consumer(s)  | Payload shape   |
|--------------------|-------------|--------------|-----------------|

### ADRs
#### ADR-001: [Title]
Status: Proposed
Context: …
Decision: …
Consequences: …
Alternatives: …

### Technology Choices
| Layer      | Technology | Rationale |
|------------|------------|-----------|
| Backend    | …          | …         |
| Frontend   | …          | …         |
| Database   | …          | …         |

The approved choices are recorded in `docs/overview/tech-stack.md`, which every later phase reads.
```

**Gate 2 checklist:**
- [ ] Every NFR maps to an architectural decision
- [ ] All bounded contexts named with clear ownership
- [ ] ADR produced for every non-obvious technology or pattern choice
- [ ] API contracts defined (method, path, request/response shape, auth)
- [ ] Service map shows sync vs async communication
- [ ] No implementation detail (no code, no file names)
- [ ] Human agrees the design matches their vision

---

## Phase 3 — Test Design & Test Data

**Objective:** Produce structured, implementation-independent test cases ready for automation.

**Skill:** `software-tester-design`

**Inputs:** Approved Phase 1 (stories + AC) + Phase 2 (API contracts, service map, ADRs).

**Process:**
1. For each story's acceptance criteria, identify the SUT and its input/output boundaries.
2. Apply test design techniques per input field: EP, BVA, Decision Tables, State Transition.
3. Map stories to test levels: unit for logic, API for contracts, E2E for critical journeys.
4. Design concrete test data (factories, boundary values, negative cases).
5. Apply error guessing to API contracts and user flows.
6. Produce the coverage matrix.
7. Flag security and performance TCs from NFRs.

**Deliverable format:**
```markdown
## Phase 3 Deliverable — Test Suite Design

### Coverage Matrix
| Area              | Unit | Component | API | E2E | Security | Perf |
|-------------------|------|-----------|-----|-----|----------|------|
| [story name]      |  ✓   |     ✓     |  ✓  |  ✓  |          |      |

### Test Cases

#### TC-A-001: [Name]
Priority: P1
Level: API
Technique: Use Case / BVA
Preconditions: …
Action: POST /api/orders { … }
Expected: HTTP 201, body {orderId, total}, stock decremented
Test Data: | Field | Value | Why |

[... all TCs ...]

### Test Data Specification
[factories, boundary value tables, seed data requirements]

### Gaps & Risks
- [What's not covered and why]
```

**Gate 3 checklist:**
- [ ] Every AC has at least one TC-xxx
- [ ] Every TC has concrete test data (no "valid email" — actual values)
- [ ] Happy path, validation errors, auth/authz, and edge cases all covered
- [ ] State transitions tested (valid + invalid)
- [ ] Security TCs for auth bypass and injection present
- [ ] Performance TCs reference NFR thresholds
- [ ] Coverage matrix shows no unexplained gaps
- [ ] Human agrees test coverage is sufficient

---

## Phase 4 — Task Breakdown

**Objective:** Decompose the approved design into the tasks of `dev-plan.md`, in the format
`orchestrator` runs.

**Skill:** `skill-orchestrator` itself — read `references/task-breakdown.md`.

**Inputs:** Approved Phase 1 (stories), Phase 2 (design, tech stack), Phase 2.5 (contracts, when
it ran), Phase 3 (`test-cases.md`).

**Process:**
1. For each bounded context / service, create implementation tasks.
2. Give each task the skill that builds it (`agent:`), from the task type and the contract's
   `implementation.skill`.
3. Identify dependencies between tasks (nothing builds on a missing foundation).
4. Cite, in each task, the test cases of `test-cases.md` it must make pass, and write its unit
   cases as the TDD contract.
5. Add the last task: automate the end-to-end cases, owned by `software-tester-automation`.

**Deliverable:** `docs/features/{feature}/{version}/dev-plan.md` with `status: draft`, in the
format of `../orchestrator/refs/dev-plan-format.md`.

**Gate 4 checklist:**
- [ ] Every story from Phase 1 has at least one implementation task
- [ ] Every TC from Phase 3 is cited by the task that automates it (TC-E by the last task)
- [ ] Every `agent:` names an installed skill; no task spans two skills
- [ ] Dependencies are explicit — no task references something not yet built
- [ ] Foundation tasks (infrastructure, schema, shared types) come first and hold no feature code
- [ ] No task is larger than `L`
- [ ] Human agrees the breakdown is correct and complete

---

## Phase 5 — Build Order and Shared Contracts

**Objective:** Define the exact build order, the interface contracts between tracks, and the
mock strategy, so frontend and backend tasks can be built in either order without waiting on
each other.

**Skill:** `skill-orchestrator` itself — read `references/sw-orchestration.md`.

**Inputs:** The Phase 4 `dev-plan.md` (draft), the Phase 2 API contracts, the Phase 2.5 build
order when there is one.

**Process:**
1. Fix the API contract as one shared source of truth (a typed schema both sides generate from
   or validate against, in the way `docs/overview/tech-stack.md` says).
2. Order the tracks: backend, frontend, test.
3. Identify the critical path (what blocks everything else).
4. Define the mock/stub strategy so UI tasks do not depend on unfinished API tasks.
5. Name the integration checkpoint (the task after which the UI uses the real API).
6. Make every task's `depends_on` agree with the above.

**Deliverable:** a `## Build order and contracts` section in `dev-plan.md` (format:
`references/sw-orchestration.md`). When the owner approves, the plan becomes
`status: approved`, gets its row in `docs/todo.md`, and is committed.

**Gate 5 checklist:**
- [ ] API contracts are fully typed (request + response + error shapes)
- [ ] Frontend mock strategy defined (the mocks match the API contract)
- [ ] No UI task depends on an API task except through the integration checkpoint
- [ ] Integration checkpoint defined (which task connects UI and API)
- [ ] `depends_on` of every task matches the build order; the graph has no cycle
- [ ] Human agrees the plan is executable

---

## Phase 6 — Engineering

**Objective:** Build every task of the approved plan, test-first.

**Who runs it:** `orchestrator` (its pipeline loop), which assigns each task to the skill in its
`agent:` line: `web-developer`, `software-engineer-backend`, `rust-backend-engineer`, `ai-engineer`,
`devops-engineer`, or
the engineering skill installed for another stack. Each skill follows its own instructions and
the project's `docs/overview/tech-stack.md`; no library or pattern is prescribed here.

**There is no owner gate.** A task that passes its task gate moves to `review` and the next one
starts. The owner is asked only when a task is blocked. The lists below are what "done" means
for a task; the engineering skill checks them before it reports, and the feature gate report
gives the owner the evidence.

**A UI task is done when:**
- [ ] Its acceptance criteria are implemented, per `ux-design.md` when there is one
- [ ] Forms validate every field as the cited test cases specify
- [ ] Loading, error, and empty states are handled
- [ ] API types come from the shared contract, not from hand-written copies
- [ ] Every interactive element is reachable by keyboard

**A backend task is done when:**
- [ ] Its endpoints match the Phase 5 contract (and the domain contract, when there is one)
- [ ] Domain logic has unit tests with no I/O
- [ ] The published contract (OpenAPI, schema, event definitions) is regenerated when it changed
- [ ] Every protected endpoint checks authentication and authorization
- [ ] Logs and traces follow the project's observability rule

**An infrastructure task is done when:**
- [ ] The pipeline, image or environment it adds runs green from a clean checkout
- [ ] Secrets are referenced, never committed
- [ ] The runbook in `docs/overview/runbooks/` is updated when operations changed

---

## Phase 7 — Test Automation

**Objective:** Every test case of Phase 3 has a runnable automated test.

**Skill:** `software-tester-automation`, as the plan's last task. The engineering tasks have
already automated the unit, integration, API and component cases they cite; this task automates
the end-to-end cases and anything the others left.

**Inputs:** Approved `test-cases.md`, the code of Phase 6.

**Process:**
1. Automate the TC-E cases with the end-to-end tool in `docs/overview/tech-stack.md`.
2. Check the mapping: every TC id appears in a test title; automate what is missing.
3. Run the full suite of the test-gate rule. This task's gate is the full suite, not the task gate.
4. Write `test-report.md` with pass/fail per TC id and the numbers of the run.

**No owner gate. The task moves to `review` when:**
- [ ] Every TC-xxx has a corresponding automated test, or a line in the report saying why not
- [ ] The full suite is green on `HEAD`
- [ ] TC ids are present in test names
- [ ] No hardcoded ids — tests build their data
- [ ] Side effects are asserted (database state, events, headers)

---

## Phase 8 — Test Execution and the Feature Gate

**Objective:** Judge the built feature from evidence, and put it in front of the owner once.

**Skill:** `software-tester-execution`, then `orchestrator` for the feature gate.

**Inputs:** Every task in `review`; `test-cases.md`; `test-report.md` from Phase 7; the domain
contracts when there are any; an environment the full system runs in.

**Process:**
1. Run the full automated suite and record a result per TC.
2. Conduct exploratory testing on the P1 flows and on areas with thin automated coverage.
3. Run the accessibility audit when the feature has screens.
4. Compare measured values with the NFRs and the contracts' SLAs.
5. Triage any failure — read `references/defect-triage.md`. A defect goes back to the task that
   owns the code; the affected TCs are re-run after the fix.
6. Write the verdict into `test-report.md`: PASS, PASS WITH CONDITIONS or FAIL.
7. On PASS or PASS WITH CONDITIONS, hand over to `orchestrator` for the feature gate: the full
   suite on `HEAD`, the retrospective, the gate report. Then stop.

**Before the gate report is posted:**
- [ ] All P1 tests pass
- [ ] All P2 tests pass (or have deferrals the owner accepted, with rationale)
- [ ] Zero open P1 defects
- [ ] Accessibility audit passes WCAG 2.1 AA, when the feature has screens
- [ ] The verdict and its conditions are in `test-report.md`

**The gate itself is the owner's:** `approve`, `approve T-XXX` or `reject T-XXX: <notes>`, as
the test-gate rule says. Approval of the last task releases the feature.

---

## Re-entry rules

If a defect found in Phase 8 requires code changes:
- Severity P1 → the owning task returns to `doing` in the same plan → its task gate → re-run the affected TCs and the full suite
- Severity P2 → fix the same way, or defer as a new task in a later plan version with the owner's approval
- Design flaw (wrong behaviour, not a bug) → re-enter Phase 1 or 2 depending on scope: a new version folder
- Test gap found → add the case to a new version of `test-cases.md`, automate it, re-run Phase 8

Always write the re-entry reason under "Re-entries" in `pipeline.md` in the same turn.
