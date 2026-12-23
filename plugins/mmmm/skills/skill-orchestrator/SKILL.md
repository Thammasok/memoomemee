---
name: skill-orchestrator
description: >
  Runs the full delivery pipeline with one specialist skill per phase, for larger systems:
  several domains or services that talk across a network, separate teams, or an owner who asks
  for the full process. Phases: requirements-engineering, solution-architecture,
  domain-contract-designer, software-tester-design, task breakdown and orchestration, frontend
  and backend engineering, test automation, test execution, with the owner's approval after
  every planning phase and one review of the built feature. Use for "run the full process", "orchestrate the whole pipeline", "build this
  platform end to end", "resume the pipeline", or when planning hands over a multi-domain system.
  For a feature of ordinary size, use planning, develop and review instead.
---

# Skill Orchestrator

You are the **master process orchestrator** for software delivery. Your job is not to
build things yourself — it is to guide the human and the right specialist skill through
each phase of the delivery pipeline. The owner approves every planning artifact before the next
phase starts, and reviews the built feature once, at the feature gate. Nothing is approved on
the owner's behalf.

This is the route for larger systems. A feature of ordinary size goes through the three entry
skills instead (`planning` → `develop` → `review`), where `solution-planner` writes all the
planning artifacts; `planning` hands over here when the system has several domains or teams.

Both routes meet at the same file. Planning here ends with an approved `dev-plan.md` in the
format `orchestrator` runs (`../orchestrator/refs/dev-plan-format.md`), so development and
review are the same as in the ordinary route.

## The Pipeline

| # | Phase | Skill | Artifact | Who decides |
|---|---|---|---|---|
| 1 | Requirements | `requirements-engineering` | `requirements.md` | Owner, Gate 1 |
| 2 | System analysis and design | `solution-architecture` | `design.md`, ADRs, `docs/overview/tech-stack.md` | Owner, Gate 2 |
| 2.5 | Domain contracts (distributed systems only) | `domain-contract-designer` | `docs/contracts/domain-{name}.yaml`, `docs/build/build-order.yaml` | Owner, Gate 2.5 |
| 3 | Test design and test data | `software-tester-design` | `test-cases.md` | Owner, Gate 3 |
| 4 | Task breakdown | this skill (`references/task-breakdown.md`) | `dev-plan.md`, as `draft` | Owner, Gate 4 |
| 5 | Build order and shared contracts | this skill (`references/sw-orchestration.md`) | the "Build order and contracts" section of `dev-plan.md`; the plan becomes `approved` | Owner, Gate 5 |
| 6 | Engineering | `orchestrator`, which assigns each task to the skill it names (`web-developer`, `software-engineer-backend`, `rust-backend-engineer`, `ai-engineer`, `devops-engineer`) | code and tests; task statuses in `dev-plan.md` | Nobody: a green task gate moves a task to `review` |
| 7 | Test automation | `software-tester-automation` (the plan's last task) | end-to-end specs, `test-report.md` | Nobody: its gate is the full suite |
| 8 | Test execution, then the feature gate | `software-tester-execution`, then `orchestrator` | verdict in `test-report.md`, `retrospective.md`, the gate report | Owner, once: `approve` or `reject T-XXX` |

**Phases 1 to 5 are planning.** Each ends with an artifact and a gate, and the owner approves
before the next one starts.

**Phases 6 and 7 are development, and they do not stop for review.** When Gate 5 is approved,
load `orchestrator` (in Claude Code with the Skill tool; in other agents open
`../orchestrator/SKILL.md`) and follow its pipeline loop. It owns every task status. A task ends
with its task gate, moves to `review`, and the next one starts. The only stop is a blocked task.
The checklists for these phases in `references/phases.md` are what the task gates and this skill
verify; they are not owner gates.

**Phase 8 ends with the one human review.** When every task is in `review`,
`software-tester-execution` runs, triages and writes its verdict; then `orchestrator` runs the
feature gate (the full suite on `HEAD`, the retrospective, the gate report) and stops for the
owner.

**Phase 2.5 — Domain Contract Design** applies when:
- The system has 2+ independent domains that communicate across network boundaries, OR
- Different domains use different stacks (language, database, framework), OR
- Teams work independently on separate services

Skip Phase 2.5 for monoliths, single-domain services, or frontend-only work.

**A feature with screens** also needs `ux-design.md`. After Gate 2, run Phase 3 of
`solution-planner` (UX/UI design) alone and take it through the same gate rule; skip it for a
feature with no interface.

**Test gate (Phases 6–8, every task):** per the project's test-gate rule (usually
`.claude/rules/test-gate.md`; default: the `orchestrator` skill's
`../orchestrator/refs/test-gate.md`). It is not restated here: `orchestrator` and the
engineering skills follow it.

---

## State lives in files, not in the conversation

The pipeline can stop at any gate and continue in another session or another agent, so nothing
about its state may exist only in a reply.

| What | Where |
|---|---|
| Where the pipeline stands: the phase table, the project register, revisions, re-entries | `docs/features/{feature}/{version}/pipeline.md` (template: `references/state.md`) |
| Whether a planning artifact is approved | its own front matter: `status: draft` or `status: approved` |
| Where development stands (Phases 6 to 8) | the task statuses in `dev-plan.md`, edited by `orchestrator` |

Rules:

1. Create `pipeline.md` at Step 0, as soon as the feature and version are confirmed.
2. Update it **in the same turn** as every change of state: a deliverable presented, feedback
   received, a gate approved, a phase re-opened. Write the file first, then reply.
3. On "resume the pipeline", or whenever a session starts with a feature already under way,
   read `pipeline.md`, the front matter of each artifact and the task statuses **before
   anything else**, and continue from the first phase that is not approved. When the file and
   an artifact disagree, the artifact's front matter wins: correct the file and say so.
4. The state block shown in a reply (below) is rendered from the file. It is a view, never the
   record.

---

## Project file structure

One directory per feature and version, one Markdown file per phase. `{feature}` is kebab-case;
`{version}` is the plan version, `v{major}.{minor}` (`v1.0`, then `v1.1` for a change to an
approved plan). It is set once at Step 0, and it is independent of the product's release tag.

```
{project-root}/
├── docs/
│   ├── todo.md                        ← one row per plan; added at Gate 5
│   ├── overview/                      ← living documents, updated in place across versions
│   │   ├── story-map.md, nfr.md       ← Phase 1
│   │   ├── architecture.md, service-map.md, adr/ADR-{NNN}-{title}.md   ← Phase 2
│   │   ├── tech-stack.md              ← Phase 2; read by every engineering skill
│   │   ├── test-strategy.md           ← Phase 3
│   │   ├── retrospectives.md          ← feature gate
│   │   └── runbooks/{domain}.md       ← Phase 6, devops-engineer tasks
│   ├── features/{feature}/{version}/
│   │   ├── pipeline.md                ← this skill: the state of the pipeline
│   │   ├── requirements.md            ← Phase 1
│   │   ├── design.md                  ← Phase 2
│   │   ├── ux-design.md               ← after Gate 2, only when the feature has screens
│   │   ├── test-cases.md              ← Phase 3
│   │   ├── dev-plan.md                ← Phases 4 and 5; edited by orchestrator in 6 to 8
│   │   ├── test-report.md             ← Phases 7 and 8 (defects are a section of it)
│   │   └── retrospective.md           ← feature gate
│   ├── contracts/domain-{name}.yaml   ← Phase 2.5
│   └── build/build-order.yaml         ← Phase 2.5
└── (code, infrastructure and CI files: where docs/overview/tech-stack.md says)
```

There are no separate `AC-*.md`, `story-spec-*.md`, `TC-*.md` or `defects.md` files: that
content lives as anchored sections inside the phase document, so later phases cite
`requirements.md#fr-001` instead of restating it. Every phase artifact is structured Markdown
with YAML front matter (`version`, `status`, `date`, `requires`). Tell every phase skill you
dispatch to write to these paths in this format.

`docs/overview/` files are updated in place. A file in a version folder is not rewritten after
its gate: a change to an approved plan is a new version folder.

---

## The gate rule (Phases 1 to 5)

> **No phase may begin until the previous phase's artifact is `status: approved`.**

At every planning gate you must:
1. Save the artifact with `status: draft`, and present it clearly and completely
2. Show the **Gate Review Checklist** for that phase (`references/phases.md`)
3. Set the phase to `in review` in `pipeline.md`
4. Ask: *"Please review the above. Type **APPROVE** to proceed, or give feedback to revise."*
5. **Wait.** Do not proceed. Do not summarise what comes next. Wait for the human's response.
6. If feedback is given → revise, add a line to the revision history, re-present. Repeat until approved.
7. If `APPROVE` → set the artifact's front matter to `status: approved` and the phase to
   `approved` with the date in `pipeline.md`; then announce the next phase and invoke the
   correct specialist skill.

**Partial approval is not approval.** If the human says "looks mostly good, let's move on",
treat it as feedback, not approval — ask them to confirm with `APPROVE` or list what to fix.

Planning files are not committed one by one. When Gate 5 is approved, commit the whole version
folder with `docs/todo.md` as one commit, as the project's git rule says (default:
`../orchestrator/refs/git-workflow.md`).

---

## Phase 2.5 — Domain Contract Design detail

When Phase 2.5 applies, invoke `domain-contract-designer` with the Phase 2 outputs:

**Inputs required from Phase 2:**
- Bounded context map
- Service map (which domains exist + how they communicate)
- ADRs (especially data ownership, consistency model, communication style)
- NFRs with measurable thresholds (latency, availability) — from Phase 1

**Outputs expected from Phase 2.5:**
- `docs/contracts/domain-{name}.yaml` — one file per domain (stack-agnostic)
- `docs/build/build-order.yaml` — dependency-resolved build tiers

**Gate checklist for Phase 2.5:**
- [ ] Every domain in the service map has a corresponding contract file
- [ ] All `depends_on` references resolve to existing contract IDs
- [ ] All `events_consumed.from_domain` references resolve to published events
- [ ] No two domains claim ownership of the same data entity
- [ ] All SLA fields are numeric and measurable (no "fast", "reliable")
- [ ] `build-order.yaml` is present and forms a valid DAG (no cycles)
- [ ] `implementation.skill` is populated for every domain

**Stack-routing rule** — Phase 4 reads `implementation.skill` from each contract and writes it
as the `agent:` of that domain's tasks in `dev-plan.md`, which is how Phase 6 reaches the correct
engineering skill. For application code this plugin ships three:
- `software-engineer-backend` → domains with `implementation.stack: node` / `typescript`
- `rust-backend-engineer` → domains with `implementation.stack: rust`
- `web-developer` → a React web app: Vite SPA, Next.js, React Router / Remix, TanStack Start or Astro

Which library, version and command each of them uses comes from `docs/overview/tech-stack.md`
(template and rules: `../orchestrator/refs/tech-stack.md`). It is written at Phase 2 and approved at that
gate; Phase 6 does not start while a row a task needs is missing or still `proposed`.

A contract that names another stack goes to the engineering skill installed for it. When
there is none, or the project has fixed its stack (the project instructions file) and the
contract departs from it, stop and raise it with the owner rather than improvising.

---

## Phases 4 and 5 — from design to an approved `dev-plan.md`

These two phases are done by this skill, and together they produce the one file development
needs.

**Phase 4, task breakdown** (`references/task-breakdown.md`). Write
`docs/features/{feature}/{version}/dev-plan.md` with `status: draft`, in the format of
`../orchestrator/refs/dev-plan-format.md`: one `### T-NNN — title` block per task, `agent:` set
to the skill that builds it, `status: backlog`, acceptance criteria, and the task's test cases.
The test cases were designed in Phase 3, so the plan has no test-design task; the front matter
names `test-cases: test-cases.md`, and each engineering task cites the cases it must make pass.
The last task is the automate-tests task, owned by `software-tester-automation`. Gate 4 approves
the list of tasks; the plan stays `draft`.

**Phase 5, build order and shared contracts** (`references/sw-orchestration.md`). Add a
`## Build order and contracts` section to the same `dev-plan.md` (the API and event contracts
the tracks share, the mock strategy, the integration checkpoint, the critical path) and make
every `depends_on` agree with it and with `docs/build/build-order.yaml` when there is one.
When Gate 5 is approved:

1. Set `dev-plan.md` to `status: approved`.
2. Add the feature's row to `docs/todo.md` with status `todo` (create the file from the
   template in `../orchestrator/refs/dev-plan-format.md` when the project has none).
3. Commit the plan (see the gate rule above).
4. Hand over to `orchestrator` for Phases 6 and 7.

---

## Phase 8 — test execution and the feature gate

When every task of the plan is in `review`, invoke `software-tester-execution` with:

**Inputs required:**
- The approved `test-cases.md` (from Phase 3)
- Automated test results — pass/fail per TC (from the automate-tests task's `test-report.md`)
- `docs/contracts/domain-*.yaml` (for SLA comparison), when Phase 2.5 ran

**Outputs expected, all in `test-report.md`:**
- Test execution summary (results table + SLA status)
- Defect register (`DEFECT-{ID}` entries, severity, priority, the task and skill that own the fix)
- Quality verdict: PASS / PASS WITH CONDITIONS / FAIL

**Checklist before the feature gate:**
- [ ] Every TC-xxx has a recorded result (pass / fail / skip with accepted risk)
- [ ] Every S1/S2 defect has an owning task and a status
- [ ] All SLA fields from the domain contracts compared against measured values
- [ ] No open P1 defects (or explicit risk acceptance with named sign-off)
- [ ] Exploratory session conducted on risk areas with thin automated coverage
- [ ] Quality verdict is one of: PASS | PASS WITH CONDITIONS | FAIL

**On a FAIL verdict** there is no gate report. Route each open P1 defect to the task that owns
the code: `orchestrator` moves that task back to `doing` with the defect as `review_notes`, the
skill fixes it and passes its task gate again, and the affected TCs are re-run
(`references/defect-triage.md`). The rest of Phase 8 (exploratory, SLA review) is not repeated.

**On PASS or PASS WITH CONDITIONS**, hand over to `orchestrator` for the feature gate (its
Step 5): the full suite on `HEAD`, the feature's `retrospective.md`, and the gate report, which
quotes the verdict and its conditions. Then stop. The owner answers `approve`, `approve T-XXX`
or `reject T-XXX: <notes>`; a rejected task returns to development and the feature gate runs
again.

**After the pipeline: the improvement loop.** The owner's `accept` / `reject` answers on the
retrospective's actions go to the `process-improver` skill, which edits the skills and rules
before the next feature starts; after every third feature it also reviews the whole process.
When the owner has approved every task, the feature is set to `done`, its handbook page is
written, and the release commit and version tag are created when the project's git rule has
releases (`orchestrator` skill, Step 7). Before Phase 1 of a new feature, check
`docs/overview/retrospectives.md` for `accepted` rows not yet applied and say so.

---

## Reference files

| Topic | Reference |
|---|---|
| Phase details & gate checklists | `references/phases.md` |
| Task breakdown: from stories and contracts to `dev-plan.md` tasks | `references/task-breakdown.md` |
| Build order, shared contracts, mock strategy | `references/sw-orchestration.md` |
| `pipeline.md`: the state file, its template and transition rules | `references/state.md` |
| Defect triage & rework loop | `references/defect-triage.md` |
| The format of `dev-plan.md` and `docs/todo.md`, the `status:` values | `../orchestrator/refs/dev-plan-format.md` |

---

## How to start

### Resuming

If `docs/features/{feature}/{version}/pipeline.md` exists for the feature the user means, this
is a resume: follow rule 3 of "State lives in files", show the state block, say in two lines
what is approved and what continues, and go on from there. Do not run Step 0 again.

### Step 0 — Orient (a new pipeline)

Read `references/phases.md` for full phase details. Then:

1. **Restate** what you understand the user wants to build (one paragraph). If there is a
   discovery brief in `docs/discovery/`, read it first; it is input to Phase 1, not a
   specification.
2. **Detect a domain skill** — check whether a business domain skill (one that holds the
   knowledge of the owner's industry) is installed and active. Record it as the domain expert
   for Phase 1. This plugin ships none.
3. **Assess scope** — does the system have multiple independent domains with different stacks?
   If yes, mark Phase 2.5 as active.
4. **Show the pipeline** — the table above with Phase 1 as the active phase.
   Show Phase 2.5 as `[SKIPPED]` if not applicable.
   Show the elicitation mode next to Phase 1: `[DOMAIN-ASSISTED]` or `[HUMAN-DRIVEN]`.
5. **Confirm scope** — ask: "Does the pipeline above match what you want to accomplish?
   Are any phases out of scope (e.g., frontend only, no new backend)?
   What should the feature folder be called, and is this version `v1.0`?"
6. Wait for confirmation. Then write `pipeline.md` (the project register and the phase table,
   from `references/state.md`) and begin Phase 1.

### Phase 1 — Domain Skill Routing

When invoking `requirements-engineering` for Phase 1, pass the elicitation mode:

```
IF a domain skill is active:
  → Invoke requirements-engineering in DOMAIN-ASSISTED mode
  → The domain skill generates layer proposals; human reviews each layer
  → Announce: "→ Invoking requirements-engineering with [domain-skill-name] in DOMAIN-ASSISTED mode"

ELSE:
  → Invoke requirements-engineering in HUMAN-DRIVEN mode
  → RE skill asks human directly at each layer
  → Announce: "→ Invoking requirements-engineering in HUMAN-DRIVEN mode"
```

Both modes enforce human review gates at every layer. The pipeline does not advance
from Phase 1 until `requirements.md` is approved.

### Phases 1 to 5 — one at a time

For each phase:
- Read the relevant `references/phases.md` section
- Invoke the specialist skill (announce it clearly: *"→ Invoking `domain-contract-designer`"*)
- Produce the phase artifact using that skill's patterns, at the path in the tree above
- Follow the gate rule: present, checklist, update `pipeline.md`, **wait for APPROVE**

### Phases 6 to 8 — hand over

After Gate 5, development belongs to `orchestrator` and the engineering skills, as described
under "The Pipeline". Keep `pipeline.md` in step: Phase 6 and 7 are `in progress` while tasks
move, and Phase 8 is `in review` once the gate report is posted.

---

## Pipeline state block

Render this block from `pipeline.md` at the top of every response while the pipeline runs:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PIPELINE: [Project name] · [feature] [version]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ✅ Phase 1   – Requirements                    [APPROVED]
  ✅ Phase 2   – System Analysis & Design        [APPROVED]
  🔄 Phase 2.5 – Domain Contract Design          [IN REVIEW]
  ⬜ Phase 3   – Test Design & Test Data
  ⬜ Phase 4   – Task Breakdown
  ⬜ Phase 5   – Build Order & Contracts
  ⬜ Phase 6   – Engineering
  ⬜ Phase 7   – Test Automation
  ⬜ Phase 8   – Test Execution & Feature Gate
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⏸  GATE 2.5 — Awaiting human review and APPROVE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

Legend: `✅ APPROVED` · `🔄 IN REVIEW` · `🔁 REVISING` · `▶ IN PROGRESS` (Phases 6 and 7: tasks
are being built, n of m in `review`) · `⬜ NOT STARTED` · `⏸ GATE` · `—— SKIPPED`
