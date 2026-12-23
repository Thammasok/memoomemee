---
name: planning
description: >
  Entry point for the planning state of a feature: finds where the feature stands, then hands
  over to the skill that continues it (solution-planner by default). Use when the user says
  "planning", "start planning", "plan this feature", "continue the plan", "what is left to plan",
  describes a feature to build without naming a skill, or asks where a feature stands and what
  the next step is ("where were we", "what comes next", "continue the feature"). It only routes: requirements, design,
  UX design and the dev plan are written by the skill it hands over to. Not for development of an
  approved plan (use develop) and not for a question that needs no plan.
---

# Planning

The entry point for the first of three states: **planning** → `develop` → `review`. The optional
`discovery` state may come before it. This skill
decides where to start and which skill does the work. It adds no steps of its own: once it has
handed over, the other skill's instructions are the only ones that apply. Every skill it names can
still be called directly.

## 1. Find the feature

- Read `docs/todo.md` and list `docs/features/`. If the user named a feature, find its newest
  `v<version>/` folder. `docs/todo.md` lists only features whose plan is approved, and a project
  may not have it yet: the folders are what counts.
- If no feature is named and several are open, show them in one short list and ask which. If none
  exists, this is a new feature: ask for it in one sentence.
- Look in `docs/discovery/` for a brief on the same idea. A brief is optional and planning never
  waits for one. When one exists with `status: ready`, it is the input to phase 1: pass its path
  to the skill that takes over. That skill starts from the brief but does not take it as settled:
  it checks it, questions what is unclear or does not hold, and advises (see its own
  instructions). It only skips re-asking what the brief already answers well. When it is still `exploring`, or has an open question
  marked as blocking planning, tell the owner and let them choose: finish it in `discovery`, or
  plan now and carry the question as an open question. A `parked` or `dropped` brief is a reason
  to ask before planning that idea at all.

## 2. Read its state

Planning writes four artifacts into `docs/features/<feature>/v<version>/`, in this order. The
first one that is missing, or whose front matter does not say `status: approved`, is where
planning continues (`draft` means it is written and waits for the owner):

| Artifact | Phase |
|---|---|
| `requirements.md` | 1 Requirements |
| `design.md` | 2 System design |
| `ux-design.md` | 3 UX/UI design (skipped for a feature with no interface) |
| `dev-plan.md` | 4 Development plan |

If the folder holds a `pipeline.md`, the feature is on the larger-system route and that file
says where it stands: hand over to `skill-orchestrator` to resume it (step 3), whatever the
table above shows.

Also check `docs/overview/tech-stack.md`. If the project has none, say so: the design phase will
create it (`../orchestrator/refs/tech-stack.md`).

If `dev-plan.md` says `status: approved`, planning is finished. Say so, give the count of tasks in each
status, and point to `develop` (or to `review` when every task is in `review`). A change to an
approved plan is a new version folder, not an edit.

## 3. Choose who continues

| Situation | Hand over to |
|---|---|
| A feature of ordinary size (the default) | `solution-planner`, at the phase found in step 2 |
| Two or more domains or services that talk across a network, separate teams, or the owner asks for the full process | `skill-orchestrator`, which runs one specialist skill per phase |
| Only one thing is wanted: requirements in depth, an architecture decision, or test cases | `requirements-engineering`, `solution-architecture` or `software-tester-design` |
| The owner is not sure what to build, or wants to talk the idea through first | `discovery`. Offer it once; if they prefer to plan now, plan. |

## 4. Hand over

Tell the owner in two lines what was found (feature, version, the phase that continues) and which
skill takes over. Then load that skill (in Claude Code with the Skill tool; in other agents open
`../<skill>/SKILL.md`) and follow it from that phase. Its phase gates are the owner's gates: do
not approve an artifact on the owner's behalf, and do not start development from here.
