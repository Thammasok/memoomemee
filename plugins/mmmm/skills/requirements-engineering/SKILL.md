---
name: requirements-engineering
description: >
  Use this skill for any requirements engineering task — eliciting, analyzing, specifying, validating, or managing software/system requirements. Trigger whenever the user mentions: writing requirements, user stories, use cases, functional or non-functional requirements, acceptance criteria, stakeholder interviews, requirements traceability, requirements review, change requests, scope definition, or user story mapping. Also trigger for phrases like "define what the system should do", "capture stakeholder needs", "write a requirements document", "BRD", "SRS", "MRD", "product requirements", "story map", or "backlog mapping". Covers the full IEEE/IIBA/BABOK-aligned requirements lifecycle — starting with User Story Mapping to establish shared scope, then through elicitation, analysis, specification, validation, and management — with practical techniques and templates.
---

# Requirements Engineering Skill

A comprehensive skill for producing high-quality, traceable, and validated requirements across the full engineering lifecycle.

## When to use this skill
Trigger for any of the following activities:
- Building a User Story Map to define product scope and release slices
- Eliciting needs from stakeholders (interviews, workshops, surveys, observation)
- Analyzing and negotiating conflicting or ambiguous requirements
- Writing specifications: BRD, SRS, MRD, PRD, user stories, use cases
- Validating requirements (reviews, walkthroughs, prototyping)
- Managing requirements: traceability, versioning, change control, prioritization

---

## The Requirements Engineering Lifecycle

**Start here → User Story Mapping → then proceed through phases 1–5.**

---

### Step 0 — User Story Mapping (Start Here)

**Goal:** Build a shared visual understanding of the product scope before writing any individual requirement. This prevents the "flat backlog" problem where stories lose context and sequence.

**What it is:** A 2D map created collaboratively with stakeholders:
- **Horizontal axis (top row)** — User Activities (high-level goals, left to right in workflow order)
- **Second row** — User Tasks (the steps users take within each activity)
- **Vertical axis (below tasks)** — Stories sliced by release priority (top = must-have MVP, lower = later releases)

**Story Map Structure:**
```
┌─────────────────────────────────────────────────────────────┐
│  ACTIVITY 1         │  ACTIVITY 2         │  ACTIVITY 3     │  ← Backbone (user goals)
├─────────────────────┼─────────────────────┼─────────────────┤
│ Task 1.1 │ Task 1.2 │ Task 2.1 │ Task 2.2 │ Task 3.1        │  ← Walking skeleton
├──────────────────────────────────────────────────────────────┤
│  Story A  Story B   │  Story C            │  Story D        │  ← Release 1 (MVP)
├──────────────────────────────────────────────────────────────┤
│  Story E            │  Story F  Story G   │                 │  ← Release 2
├──────────────────────────────────────────────────────────────┤
│  Story H            │                     │  Story I        │  ← Release 3 / backlog
└─────────────────────────────────────────────────────────────┘
```

**How to run a Story Mapping session:**

1. **Set the narrative** — Agree on the user persona(s) and the end-to-end journey being mapped (e.g., "A customer buying a product online")
2. **Identify Activities** — Ask: "What are the big things users do?" (4–8 activities is typical). Write on index cards / sticky notes; place left to right in journey order.
3. **Break into Tasks** — For each activity, ask: "What steps does the user take?" Place tasks below their activity in sequence.
4. **Brain-dump Stories** — For each task, write all the stories you can think of (don't filter yet). Stack them below the task. Use whichever story card format fits your team (see **Story Card Formats** below).
5. **Slice releases** — Draw horizontal lines to group stories into releases. Stories above the first line = MVP; below = future releases. Ask: "What's the minimum set of stories that delivers value end-to-end?"
6. **Validate the map** — Walk the map left to right, top to bottom. Does it tell a coherent user journey? Are there gaps?

**Outputs from Story Mapping:**
- Prioritized, context-aware story backlog (not a flat list)
- Defined MVP scope with rationale
- Identified gaps and missing stories
- Shared team understanding of the user journey
- Release slice plan

**Tools for Story Mapping:**
- Physical: sticky notes, whiteboard, masking tape for swim lanes
- Digital: Miro, FigJam, StoriesOnBoard, FeatureMap, Jira (Story Map view)

**Story Card Formats for the Map:**

Story mapping is format-agnostic. The map is the structure; the card format is just how you write each story. Pick the format that fits your team's context:

| Format | Template | Best For |
|---|---|---|
| **Role-Goal-Benefit** (classic) | As a [role], I want [goal], so that [benefit]. | Agile teams, product backlogs |
| **Job Story** | When [situation], I want to [motivation], so I can [outcome]. | Jobs-to-be-done, context-heavy features |
| **Given/When/Then** | Given [context], when [action], then [result]. | BDD teams, testability-first |
| **Short title only** | [Verb] + [noun] (e.g., "Reset password", "Export report") | Early mapping sessions, sticky notes |
| **Problem statement** | [User] needs a way to [goal] because [problem]. | Discovery phase, innovation work |
| **Shall statement** | The system shall [action] when [condition]. | Regulated/formal contexts (FDA, DO-178) |
| **OKR-style** | Objective: [outcome]. Key result: [measurable signal]. | Strategy-driven roadmaps |

**Guidance:**
- For **early discovery / workshop sessions** — use short titles or problem statements; don't slow the flow with full templates.
- For **agile delivery** — switch to Role-Goal-Benefit or Job Stories once the map is stable and stories move into the sprint backlog.
- For **regulated / safety-critical systems** — use Shall statements throughout so the map directly feeds the SRS.
- You can **mix formats on the same map** — Activities and Tasks are always plain noun phrases; only the story cards below them need a format.

**When to skip / abbreviate:**
- Very small feature (<5 stories, well-understood scope) → go straight to Phase 1
- Maintenance/bug fix work → go straight to Phase 3 (Specification)
- Existing map already exists → review and update it, then continue

---
### Step 0.5 — Elicitation Loop (Story-Level Drill-Down)

**Goal:** For each story on the map, systematically drill from "what" down to
measurable detail — conditions, data, and NFRs — before writing a single formal
requirement. Repeat the loop once per story until all four layers are complete.

**When to run:** After Step 0 (Story Map) is stable. Run one loop per story,
starting with MVP (Release 1) stories, before moving to Phase 1.

---

#### Mode Detection — Domain Expert Skill vs Human-Driven

Before starting the loop, check whether a Business Domain Skill is present in context:

```
IF a domain skill is active (a skill that holds the knowledge of the owner's industry):
  MODE = DOMAIN-ASSISTED
  - Domain skill generates initial answer for each layer
  - RE skill challenges, cross-checks, and surfaces gaps
  - Human reviews and approves each layer before advancing
  - Domain skill fills knowledge gaps; human corrects domain errors

ELSE (no domain skill available):
  MODE = HUMAN-DRIVEN
  - RE skill asks human directly at each layer using the question sets below
  - Wait for human response before writing anything
  - Never invent domain answers; only record what human provides
```

In BOTH modes: human review gate is mandatory at every layer.
Domain skill output is a starting point, not a final answer.

---

#### The Loop (one iteration per story)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  STORY: [short title from story map]                                         │
├──────────────┬───────────────────────────────────────────────────────────────┤
│  Layer 1     │  BACKBONE                                                     │
│              │  What does this story do?                                     │
│              │  Ask / generate → human approves → lock                       │
├──────────────┼───────────────────────────────────────────────────────────────┤
│  Layer 2     │  CONDITIONS                                                   │
│              │  What are all the ways this story can end?                    │
│              │  Ask / generate → human approves → lock                       │
├──────────────┼───────────────────────────────────────────────────────────────┤
│  Layer 3     │  DATA                                                         │
│              │  For each condition: what data moves?                         │
│              │  Ask / generate → human approves → lock                       │
├──────────────┼───────────────────────────────────────────────────────────────┤
│  Layer 4     │  NON-FUNCTIONAL                                               │
│              │  What measurable quality thresholds apply?                    │
│              │  Ask / generate → human approves → lock                       │
├──────────────┼───────────────────────────────────────────────────────────────┤
│  Gate        │  All layers approved? YES → story complete, move to next      │
│              │                       NO  → return to failing layer           │
└──────────────┴───────────────────────────────────────────────────────────────┘
```

Repeat for every story. When all MVP stories pass the gate → proceed to Phase 1.

---

#### Layers, story gate and outputs

Read `references/elicitation-loop.md` before running the loop. It holds, for each layer, the
purpose, the question set for both modes, the output format and the review gate:

| Part | What it settles |
|---|---|
| Layer 1 — Backbone | The one-line intent of the story |
| Layer 2 — Conditions | Every path the story can take; these become the acceptance criteria |
| Layer 3 — Data | Every field that moves, for each condition |
| Layer 4 — Non-Functional | Measurable quality targets for this story |
| Story Gate | The check that ends an iteration; advance only after APPROVE |
| Story Specification Card | The output of one iteration, one card per story |
| Elicitation Loop State Block | The progress block to maintain and display during Step 0.5 |

---

### Phase 1 — Requirements Elicitation

**Goal:** Discover and capture stakeholder needs before writing any requirement.

**Elicitation Techniques:**

| Technique | Best For | Output |
|---|---|---|
| Structured Interview | Individual stakeholders, deep dives | Interview notes, raw needs list |
| Focus Group / Workshop | Cross-functional alignment | Affinity diagrams, consensus needs |
| Observation / Job Shadow | Implicit/tacit needs, workflow gaps | Process notes, pain-point list |
| Survey / Questionnaire | Large groups, quantitative data | Prioritized need clusters |
| Document Analysis | Existing systems, regulations | Derived requirements, constraints |
| Prototyping / Mockups | UI/UX needs, vague concepts | Validated user stories |
| Brainstorming | Innovation, early-stage | Raw idea backlog |
| Use Case Workshops | System boundaries, actors | Use case outlines |

**Elicitation Checklist:**
- [ ] Identify all stakeholder roles (users, sponsors, regulators, ops, support)
- [ ] Understand business context and goals
- [ ] Clarify system boundaries (what is in/out of scope)
- [ ] Capture as-is vs. to-be process differences
- [ ] Document assumptions and dependencies
- [ ] Record open issues and follow-ups

**Template — Elicitation Interview Guide:**
```
Project: ___________   Stakeholder: ___________   Date: ___________

1. What is your primary role in this system/process?
2. What are the top 3 problems you need solved?
3. How do you measure success today?
4. What constraints exist (time, budget, tech, regulatory)?
5. What would an ideal outcome look like?
6. Are there edge cases or exceptions I should know about?
7. Who else should I talk to?
```

---

### Phase 2 — Requirements Analysis & Negotiation

**Goal:** Resolve ambiguity, conflicts, and gaps; prioritize and model requirements.

**Analysis Activities:**
- **Gap analysis** — compare as-is vs. to-be; surface missing requirements
- **Conflict resolution** — identify contradictory stakeholder needs; negotiate trade-offs
- **Feasibility assessment** — flag technical, schedule, or budget constraints
- **Decomposition** — break epics/themes into features, features into stories
- **Modeling** — use diagrams to expose implicit logic

**Modeling Techniques:**

| Model | Purpose | Tool |
|---|---|---|
| Context Diagram | System boundary & external actors | Draw.io, Lucidchart |
| Data Flow Diagram (DFD) | Information flows between processes | Visio, Miro |
| Entity-Relationship (ER) Diagram | Data model | dbdiagram.io |
| State Machine / State Chart | Object lifecycle | Miro, PlantUML |
| BPMN Process Flow | Business process logic | Camunda, Lucidchart |
| User Journey Map | End-to-end UX flow | Miro, FigJam |
| Decision Table | Complex conditional logic | Excel, Confluence |

**Prioritization Techniques:**
- **MoSCoW** — Must Have / Should Have / Could Have / Won't Have
- **Kano Model** — Basic needs, performance needs, delighters
- **WSJF (Weighted Shortest Job First)** — Value ÷ cost of delay (SAFe)
- **Dot voting / Planning Poker** — Team-based relative prioritization

**Conflict Negotiation Steps:**
1. State each conflicting requirement explicitly
2. Identify the underlying stakeholder goal behind each position
3. Explore options that satisfy both goals
4. Escalate unresolvable conflicts to sponsor with options + trade-off analysis

---

### Phase 3 — Requirements Specification

**Goal:** Produce clear, complete, consistent, unambiguous, verifiable requirements documents.

Read `references/specification-templates.md` for the format of each artifact before writing it:

| Artifact | Use it for |
|---|---|
| Functional requirement (FR) | What the system must do, one verifiable statement each |
| Non-functional requirement (NFR) | A quality attribute with a measurable target |
| User story (agile format) | A need from a user's point of view, with acceptance criteria |
| Use case specification | Actor and system interaction, main and alternate flows |
| Document types (BRD, SRS, MRD, PRD) | Choosing the document for the audience |
| User flow / business flow | The end-to-end journey across actors, systems and decision points |

---

### Phase 4 — Requirements Validation

**Goal:** Confirm requirements are correct, complete, and approved before development begins.

**Validation Techniques:**

| Technique | Description | When |
|---|---|---|
| **Formal Review / Inspection** | Structured walkthrough with checklist; defects logged | Before baseline |
| **Peer Walkthrough** | Informal author-led reading with stakeholders | Drafts |
| **Prototype Review** | Stakeholders validate against wireframes/mockups | UI-heavy systems |
| **Acceptance Test Design** | Write tests from requirements; gaps reveal missing specs | Before sprint start |
| **Model Validation** | Check data/process models against business rules | Data-heavy systems |
| **Requirements Workshop (Sign-off)** | Live stakeholder session; formal approval | Baselined docs |

**Validation Checklist:**
- [ ] All requirements traceable to a business goal or stakeholder need
- [ ] No contradictions between requirements
- [ ] All NFRs include measurable thresholds
- [ ] All edge cases and exceptions addressed
- [ ] Every limit states its scope (per account, per container) and what the system answers past it;
      the largest accepted amount or length is named; blank or whitespace-only text has a rule; the time
      zone behind "today" is named. An unanswered one becomes an owner question now, not a blocked test
      case later
- [ ] Stakeholders have reviewed and signed off
- [ ] Requirements are technology-neutral (unless constrained)
- [ ] Glossary of terms defined
- [ ] Assumptions documented

---

### Phase 5 — Requirements Management

**Goal:** Maintain requirements integrity throughout the project lifecycle.

**Traceability Matrix (RTM):**

| Req ID | Business Need | Design Doc | Test Case | Status | Priority |
|---|---|---|---|---|---|
| FR-001 | BN-003 | DD-Section 4.2 | TC-015, TC-016 | Approved | Must |
| NFR-007 | BN-010 | DD-Section 6.1 | TC-042 | Draft | Should |

**Change Control Process:**
1. **Request** — Stakeholder submits change request (CR) with rationale
2. **Impact Analysis** — Assess scope, effort, schedule, cost, risk impact
3. **Decision** — Change Control Board (CCB) approves, defers, or rejects
4. **Update** — Requirements document versioned; RTM updated
5. **Communicate** — Affected teams notified; downstream artifacts flagged for update

**Version Control Practices:**
- Use semantic versioning for requirement docs: `v[major].[minor].[patch]`
- Major = baseline change, Minor = new/removed requirement, Patch = clarification
- Lock baselines with stakeholder signatures before development starts
- Track all changes with date, author, and CR reference

**Prioritization for Backlog Management:**
- Maintain living priority order; re-prioritize at each sprint/release planning
- Defer low-priority items with documented rationale, not silent deletion
- Archive (don't delete) rejected requirements with rejection reason

---

## Quick Reference: Common Pitfalls & Fixes

| Pitfall | Fix |
|---|---|
| "The system should be fast" | Add measurable SLA: "response ≤ 2s at P95 under 500 concurrent users" |
| "The system shall support users" | Specify: which users? what actions? under what conditions? |
| Gold-plating (over-specifying) | Tie every requirement to a business need in the RTM |
| Scope creep | Enforce change control; log all additions as CRs |
| Stakeholder conflict left open | Escalate with explicit trade-off options; get a decision documented |
| Requirements written as solutions | Reframe: what problem does this solve? What outcome is needed? |
| Missing NFRs | Systematically review each NFR category; interview ops/security/legal |
| Ambiguous acceptance criteria | Use Given/When/Then format; have a developer write a test case as validation |

---

## Tools Reference

| Activity | Tools |
|---|---|
| Requirements management | Jira, Azure DevOps, IBM DOORS, Helix RM, Confluence |
| Modeling & diagrams | Lucidchart, Draw.io, Miro, PlantUML, Visio |
| User flows & business flows | Miro, FigJam, Lucidchart, Whimsical, Overflow |
| Prototyping | Figma, Balsamiq, Axure, Marvel |
| Test management | Zephyr, TestRail, Xray, qTest |
| Document collaboration | Confluence, Notion, Google Docs, SharePoint |
| Traceability | Jama Connect, IBM DOORS, Polarion, Orcanos |

---

## Output Formats

When producing requirements deliverables, ask which format is needed:
- **Structured table** — FR/NFR ID list for import into tools
- **Prose document** — BRD/SRS/PRD narrative format
- **User story backlog** — Markdown stories with acceptance criteria
- **Use case catalog** — Structured use case specs
- **User flow / business flow** — End-to-end journey table with decision branches, actors, and system handoffs
- **RTM** — Traceability matrix in table form
- **Review checklist** — Validation checklist for a specific doc

For large documents, read the `docx` skill at `/mnt/skills/public/docx/SKILL.md` before generating Word output.

---


## Artifacts Produced

Save output files at these paths before handing off:

- `docs/features/{feature}/{version}/requirements.md` — actors, use cases, FR/NFR, acceptance criteria and
  open questions, all in **one** document (not one file per story)
- `docs/overview/story-map.md`, `docs/overview/nfr.md` — living cross-slice docs, stay Markdown

See `skill-orchestrator` for the full project path structure.

> **House rule — artifacts are structured Markdown.**
> Phase artifacts live at `docs/features/{feature}/{version}/requirements.md` — one file per phase, Markdown with
> YAML front matter. Follow the conventions of the `solution-planner` skill (`../solution-planner/SKILL.md`).

## Skill hand-offs: downstream skills

Once requirements are defined, the following skills pick up where this one leaves off:

### → software-tester-design
Use when the user needs to turn acceptance criteria and user stories into structured
test cases (TC-xxx). That skill covers:
- Deriving test cases from acceptance criteria using EP, BVA, Decision Tables, State Transition
- Mapping story map slices to test levels (unit, API, E2E)
- Test data design, coverage matrices, and risk-based prioritisation
- User Story Mapping from a test design perspective (the `bdd.md` reference)

**Hand-off point:** Acceptance criteria are written and signed off → hand to `software-tester-design`.

### → solution-architecture
Use when requirements reveal significant architectural decisions — bounded contexts,
scalability constraints, integration patterns, or technology choices. That skill covers:
- Translating NFRs (performance, availability, security) into architectural quality attributes
- Selecting architecture styles (monolith, microservices, event-driven, CQRS)
- DDD bounded context mapping from domain requirements
- ADR production for key architectural decisions

**Hand-off point:** NFRs and system boundaries defined → hand to `solution-architecture`.

### → software-engineer-backend / web-developer
Use when requirements are ready to implement. Those skills carry implementation patterns,
project structure, and technology-specific conventions.

**Hand-off point:** Stories baselined and sprint-ready → hand to the relevant engineering skill.
