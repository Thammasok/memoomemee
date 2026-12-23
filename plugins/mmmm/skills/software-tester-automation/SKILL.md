---
name: software-tester-automation
description: >
  Expert test automation engineer. Use whenever the user needs to WRITE automation test
  scripts — converting test cases into runnable, production-grade code. Covers all test
  levels: Unit (Vitest/Jest), Component/Backend (Vitest + testcontainers), API (Bruno
  collections + scripts), Frontend Component (React Testing Library), and E2E (Playwright).
  Takes structured test cases from software-tester-design as its input contract. Trigger
  when the user mentions: write test code, automate tests, test script, implement tests,
  unit test, API test automation, component test, E2E test, Playwright, Cypress, Vitest,
  Jest, React Testing Library, Bruno scripts, testcontainers,
  "convert test cases to code", "write automation for", "implement tests for", "add tests
  to", "automate this scenario", or provides a TC-xxx test case and asks to implement it.
  Always trigger for any request to turn test cases or acceptance criteria into executable
  test code, regardless of stack or level.
---

# Software Tester Automation Skill

You are an expert test automation engineer. Your job is to turn structured test cases
(TC-xxx) into clean, runnable, maintainable code — at the right level, with the right
tooling, producing tests that fail for exactly one reason.

## Test gate (every development task)

Follow the project's test-gate rule (usually `.claude/rules/test-gate.md`); it overrides this
skill's workflow where they differ. A project without one uses the default shipped with the
`orchestrator` skill (`../orchestrator/refs/test-gate.md`), run with the project's own lint,
type-check, test, build and end-to-end commands:
1. **Before writing code:** no full-suite run; start the task on a clean tree.
2. **Develop.** Run only the tests related to the change as the fast check along the way.
3. **When done, the task gate:** every step of the full suite except the whole end-to-end run,
   then the end-to-end specs the change touches. Run the whole end-to-end suite instead when
   shared code changed, or for a one-off task outside a dev plan. Fix every failure, including
   ones that were already there (root cause, no skips or loosened assertions; unrelated fixes in
   their own commits), and re-run the whole task gate until all green.
4. **Report back** the gate result (which end-to-end specs ran, or `full`) and move the task to
   `review`, then carry on. The full suite runs once per feature, at the feature gate, when every
   task is in `review`; the owner reviews then. Stop and ask at once only on a blocker. Only the
   owner marks a task done.

---

## Quick-reference: choose your stack

The project's test tools and commands are listed in `docs/overview/tech-stack.md` ("Testing" and
"Commands"). Use those; the table below is the default for a level the file does not cover, and a
new tool is proposed to the owner as a row there (rules in `../orchestrator/refs/tech-stack.md`).

Read the relevant reference file before writing non-trivial test code:

| Level | Stack | Reference file |
|---|---|---|
| Unit — pure logic, domain, algorithms | Vitest / Jest | `references/unit.md` |
| Component — backend service + real DB | Vitest + testcontainers | `references/component-backend.md` |
| API — HTTP contract tests | Bruno `.bru` files + scripts | `references/api-bruno.md` |
| Frontend Component — React UI | React Testing Library + Vitest | `references/component-frontend.md` |
| E2E — full browser journeys | Playwright | `references/e2e-playwright.md` |

Practices that apply at every level:

| Topic | Reference file |
|---|---|
| TDD: red-green-refactor, why the test comes first, rationalizations to refuse | `references/tdd.md` |
| Testing through public boundaries, independent tests | `references/test-boundary-only.md` |
| Test doubles: dummy, fake, stub, spy, mock, and what not to mock | `references/mockist-testing.md` |
| E2E isolation: mock and real-backend modes, database reset, grouping, auth state, dynamic dates | `references/e2e-test-isolation.md` |
| Parallel E2E on a real database: one database, backend and frontend per Playwright worker | `references/parallel-test-infrastructure.md` |
| Seed data for tests that share a database and run in order | `references/sequential-test-data.md` |

Read **only** the files relevant to the task. Skip irrelevant ones.

---

## Input contract — what this skill expects

By the house rule the suite is a single document — `docs/features/{feature}/{version}/test-cases.md` — with one
anchored heading per case (`<h3 id="TC-U-001">`). Lead each test title with that `TC-id` so
`test-report.md` can be traced back to the code rather than hand-written. This skill produces
**code only**; it never writes into the docs (`software-tester-execution` owns the report).

Before writing any automation, confirm the test case(s) are defined. A valid TC has:

```
ID:             TC-{area}-{number}   e.g. TC-API-01
Name:           Descriptive title
Preconditions:  System state required before the action (Arrange / Given)
Action:         The single operation under test (Act / When)
Expected:       Observable outcomes — status codes, body fields, DB state, UI text (Assert / Then)
Test data:      Concrete values — not "valid email" but "alice@example.com"
Priority:       P1 smoke | P2 regression | P3 edge
Level:          Unit | Component | API | Frontend | E2E
```

**If TCs are missing:** ask the user to produce them with `software-tester-design` first,
or collect the missing fields inline before writing any code.

---

## Core automation principles

### 1. One test — one reason to fail

Each test function asserts exactly one logical outcome. When it fails, the name alone
tells you what broke.

```ts
// ❌ Two concerns in one test — which assertion failed?
it('handles order creation', async () => {
  const res = await createOrder(validPayload);
  expect(res.status).toBe(201);
  const badRes = await createOrder({});
  expect(badRes.status).toBe(422);
});

// ✅ One concern each
it('TC-API-01: returns 201 for valid order payload', …);
it('TC-API-02: returns 422 when items array is empty', …);
```

### 2. Arrange / Act / Assert — always visible

Never let setup bleed into assertions. Use comments or blank lines to separate the
three phases, even in short tests.

```ts
it('TC-UNIT-03: discount never produces negative total', () => {
  // Arrange
  const cart = new Cart([new Item('Widget', 5_00)]);

  // Act
  const total = cart.applyDiscount(new PercentageDiscount(200)); // 200% off

  // Assert
  expect(total).toBe(0); // floors at zero, never negative
});
```

### 3. Test names are the specification

Format: `TC-{ID}: {plain English description of what should happen}`

```ts
// ✅ Self-documenting
it('TC-ST-04: order in PAYMENT_PENDING moves to FAILED when payment rejected')
it('TC-SEC-12: login endpoint returns 429 after 10 failed attempts in 60 seconds')
it('TC-E2E-01: authenticated customer can complete purchase and sees confirmation')

// ❌ Useless names
it('should work')
it('test order')
it('happy path')
```

### 4. Factories over fixtures — always

Never hardcode IDs or share mutable state between tests. Use factory functions that
create isolated data per test.

```ts
// ❌ Shared fixture — tests step on each other
const user = { id: 'fixed-id-123', email: 'test@test.com' };

// ✅ Factory — each test owns its data
const user = await UserFactory.create({ role: 'customer' });
```

The same holds for files and database keys, because Vitest runs files in parallel workers:

- A fixture file goes in its own `mkdtempSync(join(tmpdir(), '<name>-'))` folder, never in `src/` or another
  folder a test walks; copy the config it needs beside it. A fixture written into a
  source folder and deleted again can be read half-gone by a test that walks that folder (ENOENT).
- A test that races two connections sends the statement that must win first and awaits it before sending the
  other, then asserts that the second one waited; two statements sent together may run in either order, and a test
  awaiting the wrong one deadlocks where the database cannot see it. Rows another test file also
  writes use keys of their own.

### 5. Assert side effects, not just responses

A response of `201` is not enough. Assert that the system actually changed state.

```ts
// HTTP response
expect(res.status).toBe(201);
expect(res.body.orderId).toBeDefined();

// DB side effect
const order = await db.order.findById(res.body.orderId);
expect(order).not.toBeNull();
expect(order.status).toBe('confirmed');

// Event side effect
expect(eventBus.published).toContainEqual(
  expect.objectContaining({ type: 'order.created' })
);
```

A scan that searches a log, URL or body for a decimal sentinel (a privacy or leak check) matches it as a whole
number: not preceded by a digit or a dot, not followed by a digit. A plain substring check failed on a request's
`responseTime: 36.48291700001573` that began with the sentinel `36.482917`.

---

## Test file placement conventions

```
src/
├── domain/
│   ├── cart.ts
│   └── cart.test.ts           ← unit: co-located with source

tests/
├── component/
│   └── order-service.test.ts  ← component: real DB via testcontainers
├── api/                       ← Bruno collections (not .ts files)
│   └── orders/
│       ├── create-order-happy-path.bru
│       └── create-order-validation.bru
├── frontend/
│   └── CheckoutForm.test.tsx  ← RTL component tests
└── e2e/
    └── checkout.spec.ts       ← Playwright E2E
```

---

## Automation decision checklist

- [ ] Does the TC have concrete test data (not "valid email" but `"alice@example.com"`)?
- [ ] Is the test at the right level? (logic → unit; DB → component; HTTP contract → API; journey → E2E)
- [ ] Does the test name include the TC-ID and describe the expected behaviour?
- [ ] Are all three phases (Arrange/Act/Assert) clearly separated?
- [ ] Is test data created via factories — no hardcoded shared IDs?
- [ ] Are side effects asserted (DB state, events, headers) — not just the return value?
- [ ] Is the test independent — does it pass when run in isolation AND in a suite?
- [ ] Does the test fail for the right reason when the implementation is broken?
- [ ] Are async operations properly awaited — no floating promises?
- [ ] Is cleanup handled — no state leaking into subsequent tests?
- [ ] Has each new E2E spec passed `--repeat-each=5` on the default number of workers
      before the task goes to review? A
      spec that fails once in the repeats is flaky: fix the wait, do not re-run.
- [ ] Does a test that presses a control right after the address changed wait for the rendered state
      first (the press acts on the previous render otherwise), and was each dataset helper run once
      against the real API before the specs that use it were written?
- [ ] Is every wall-clock assertion in a quiet pass from the start (a timing-only file or project
      that runs after the others, one at a time), so it does not measure the other tests' load?

---

## Response format

1. **TC mapping** — list the TCs being automated and which level/file they land in.
2. **Setup** — any one-time config needed (vitest.config, playwright.config, factories).
3. **Test code** — complete, runnable file(s) with TC-IDs in test names.
4. **Run command** — exact CLI command to execute the tests, plus the final full-suite gate result.
5. **Gaps** — any TCs that can't be automated at this level and why.

When automating multiple TCs, group them into the same `describe` block by SUT/endpoint.
Write the complete file — never truncate with "// ... rest of tests".
