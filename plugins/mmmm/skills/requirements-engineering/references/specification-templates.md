# Specification templates

The formats for Phase 3 in `SKILL.md`: functional and non-functional requirements, user
stories, use cases, the document types, and the end-to-end user flow.

#### Functional Requirements (FR)

Define **what** the system must do.

**Format — Shall Statement:**
```
FR-[ID]: The [system/actor] shall [action] [object] [condition/qualifier].
```

**Example:**
```
FR-042: The authentication service shall lock a user account after 5 consecutive
        failed login attempts within a 10-minute window.
```

**Quality Checklist per FR:**
- [ ] **Unambiguous** — one interpretation only
- [ ] **Verifiable** — can be tested with pass/fail
- [ ] **Traceable** — linked to a business need or stakeholder request
- [ ] **Feasible** — technically and economically achievable
- [ ] **Atomic** — one requirement, not a conjunction of two
- [ ] **No implementation detail** (unless intentional constraint)

#### Non-Functional Requirements (NFR)

Define **how well** the system performs. Always include a measurable threshold.

**NFR Categories & Templates:**

| Category | Measurable Template |
|---|---|
| **Performance** | The system shall process [N] transactions per second under [load] with response time ≤ [X ms] at the [P99] percentile. |
| **Availability** | The system shall achieve ≥ [99.9%] uptime measured monthly, excluding scheduled maintenance windows. |
| **Scalability** | The system shall support horizontal scaling to [N] nodes without configuration changes. |
| **Security** | All data at rest shall be encrypted using AES-256. All API calls shall require OAuth 2.0 bearer token authentication. |
| **Usability** | A new user shall be able to complete [core task] in ≤ [N minutes] without assistance, as measured by usability testing with [N] participants. |
| **Reliability / MTTR** | The system shall recover from a single-node failure within [X minutes] with zero data loss. |
| **Maintainability** | The codebase shall achieve a maintainability index score ≥ [X] as measured by [tool]. |
| **Compliance / Regulatory** | The system shall comply with [GDPR / HIPAA / SOC 2 / PCI-DSS / ISO 27001] as applicable. |
| **Portability** | The application shall run on [platforms/OS versions] without modification. |
| **Capacity** | The system shall store up to [X TB] of data with retrieval latency ≤ [Y ms]. |
| **Localization / I18n** | The UI shall support [language list] with full RTL layout support for Arabic and Hebrew. |

#### User Stories (Agile Format)

```
As a [role],
I want to [action/goal],
So that [business value/outcome].

Acceptance Criteria:
  Given [precondition]
  When [trigger/action]
  Then [expected outcome]
  And [additional outcome]
```

**INVEST Checklist for Stories:**
- [ ] **I**ndependent — can be built/shipped alone
- [ ] **N**egotiable — not a contract, open to discussion
- [ ] **V**aluable — delivers value to user or business
- [ ] **E**stimable — team can size it
- [ ] **S**mall — completable within one sprint
- [ ] **T**estable — clear pass/fail criteria

#### Use Case Specification

```
Use Case ID:     UC-[ID]
Use Case Name:   [Verb Noun, e.g., "Process Payment"]
Actor(s):        [Primary Actor] / [Secondary Actor]
Preconditions:   [State of system before use case starts]
Trigger:         [What initiates this use case]
Main Flow:
  1. [Actor does X]
  2. [System responds with Y]
  3. ...
  N. [Use case ends with outcome]
Alternative Flows:
  A1 (step M): [Condition] → [Steps] → [Rejoin at step N or terminate]
Exception Flows:
  E1 (step M): [Error condition] → [System response] → [Recovery or terminate]
Postconditions: [System state after success]
Business Rules:  [Any BR references, e.g., BR-007]
```

#### Document Types & When to Use

| Document | Use When |
|---|---|
| **BRD** (Business Requirements Doc) | Capturing business needs before solution definition |
| **SRS** (Software Requirements Spec) | Formal system-level specification (IEEE 29148) |
| **PRD** (Product Requirements Doc) | Product team scoping for a release |
| **MRD** (Market Requirements Doc) | Market-driven feature prioritization |
| **User Story Backlog** | Agile teams, iterative delivery |
| **Use Case Catalog** | Complex system interactions, formal acceptance |
| **User Flow / Business Flow** | End-to-end journey across actors, systems, and decision points |

---

#### User Flow — End-to-End Business Flow

A User Flow (also called a Business Flow or End-to-End Flow) captures **the complete journey a user or process takes across all touchpoints, actors, and systems** — including decision branches, exception paths, and handoffs between departments or services.

**When to produce one:**
- The process spans multiple systems, teams, or roles
- There are significant decision branches or exception paths that requirements alone won't capture
- Stakeholders need a shared "big picture" before diving into individual stories or specs
- Validating that all edge cases are covered before writing acceptance criteria

**User Flow vs. Related Artifacts:**

| Artifact | Focus | Granularity |
|---|---|---|
| **User Story Map** | Scope & release planning | Feature-level |
| **User Flow / Business Flow** | End-to-end journey, decisions, handoffs | Step-level |
| **Use Case** | One specific interaction in detail | Interaction-level |
| **BPMN Process Diagram** | Formal process with swimlanes & gateways | Task-level |
| **Wireframe / Prototype** | Visual UI representation | Screen-level |

**User Flow Structure:**

```
[Trigger / Entry Point]
        ↓
[Step 1: Actor does X]  →  [System responds Y]
        ↓
   [Decision?] ──── No ────→ [Exception path / Alt flow]
        │ Yes
        ↓
[Step 2: Handoff to Role B / System B]
        ↓
[Step 3: ...]
        ↓
[End State / Outcome]
```

**User Flow Template (Narrative Table format):**

| Step # | Actor / System | Action | System Response | Decision / Branch | Notes |
|---|---|---|---|---|---|
| 1 | Customer | Submits order | Order service validates cart | If cart empty → show error (Step 1a) | |
| 1a | System | Returns validation error | UI displays error message | User corrects → return to Step 1 | Exception path |
| 2 | Order Service | Creates order record | Sends confirmation email | | |
| 3 | Payment Gateway | Processes payment | Returns success/failure | If failure → Step 3a | |
| 3a | System | Payment failed | Notifies customer; holds order | Retry or cancel | |
| 4 | Warehouse System | Picks & packs | Updates inventory | | Handoff to ops |
| 5 | Courier API | Dispatches shipment | Sends tracking number | | End-to-end complete |

**User Flow Writing Guide:**
- **Start with the trigger** — what initiates the flow? (user action, event, schedule, external system)
- **Name every actor explicitly** — user roles, internal systems, external APIs, departments
- **Show every decision point** — if/else branches, validation failures, timeouts
- **Map exception paths** — what happens when things go wrong? Don't just model the happy path
- **Mark system boundaries** — where does data cross from one system/team to another?
- **End with a clear outcome** — what is the measurable end state for each path?
- **Keep steps atomic** — one action per step; split compound steps
- **Number branches** (e.g., 3a, 3b) so they're traceable back to the parent step

**Levels of detail — choose one:**

| Level | Use When | Output |
|---|---|---|
| **High-level flow** (4–8 steps) | Executive alignment, early discovery | Simple linear diagram or narrative |
| **Mid-level flow** (10–20 steps) | Sprint planning, cross-team alignment | Narrative table + flow diagram |
| **Detailed flow** (20+ steps, all branches) | Formal spec, regulated systems, QA test design | Full BPMN or detailed table with all alt/exception paths |

**Connecting flows to other artifacts:**
- Each **step** in a flow can trace to one or more **user stories** or **FRs**
- Each **decision point** should have corresponding **business rules** (BR-xxx)
- Each **exception path** should map to an **NFR** (availability, error handling) or an **alternate use case flow**
- Add flow step references to the RTM: `Flow Step 3 → FR-042, BR-007, TC-019`
