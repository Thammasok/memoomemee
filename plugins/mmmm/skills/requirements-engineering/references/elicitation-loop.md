# Elicitation loop: the four layers, the story gate and the outputs

The detail of Step 0.5 in `SKILL.md`. Run one iteration per story, in the mode chosen there
(domain-assisted or human-driven); the human review gate at every layer is mandatory.

#### Layer 1 — Backbone

**Purpose:** Lock the one-line intent before anything else.

**DOMAIN-ASSISTED:** Domain skill proposes actor, goal, and outcome based on
domain knowledge. RE skill checks: Is the actor correct? Is the outcome measurable?

**HUMAN-DRIVEN:** Ask the human:

```
Questions for Layer 1 — Backbone

1. Who performs this action?
   (A person / role? A scheduled job? An external system?)

2. What do they want to achieve in one sentence?

3. What does the system produce when this succeeds?
   (A record? A response? An event? A state change?)

4. Is this one story or actually two separate goals?
```

**Output template:**
```
Story:   [short title]
Actor:   [who initiates]
Goal:    [what they want to achieve]
Outcome: [measurable end state on success]
```

**Human review gate — Layer 1:**
```
Present the filled template to the human:
  "Here is what I understand about this story:
   [show template]
   Is this correct? Type APPROVE to lock Layer 1, or tell me what to change."

Wait. Do not proceed to Layer 2 until human types APPROVE.
```

---

#### Layer 2 — Conditions

**Purpose:** Enumerate every path the story can take.
Conditions become Acceptance Criteria and drive test case generation.

**DOMAIN-ASSISTED:** Domain skill proposes conditions based on known business rules,
edge cases, and exception patterns from the domain. RE skill checks completeness
using the heuristics below.

**HUMAN-DRIVEN:** Ask the human:

```
Questions for Layer 2 — Conditions

We are building the condition table for: [story name]
I will ask about each type one at a time.

SUCCESS cases:
  - What is the minimal valid set of inputs that makes this work?
  - Is there more than one "normal" outcome? (e.g. different user roles)

ALTERNATIVE cases (valid but non-default):
  - What optional features or variants can the user choose?
  - What happens when optional fields are provided vs omitted?
  - Are there different outcomes by user role or permission level?

EXCEPTION cases:
  - What validation rules apply to each input field?
  - What external systems can fail? What should happen when they do?
  - What if this is called twice with the same data?
  - What if the user is not authenticated or not authorized?
  - What is the worst realistic input someone could submit?
```

**Output template — condition table:**

| ID | Type | Trigger / Situation | Expected End State |
|---|---|---|---|
| C-01 | Success | [minimal valid input] | [outcome] |
| C-02 | Alternative | [variant] | [outcome] |
| C-03 | Exception | [invalid input / failure] | [error outcome] |

**Human review gate — Layer 2:**
```
Present the condition table:
  "Here are all the conditions I have identified:
   [show table]
   Are any conditions missing or wrong?
   Type APPROVE to lock Layer 2, or tell me what to add / change."

Wait. Do not proceed to Layer 3 until human types APPROVE.
```

---

#### Layer 3 — Data

**Purpose:** For each condition, name every field that moves.
Concrete field names feed directly into JSON Schema in domain-contract.yaml
and test data in software-tester-design.

**DOMAIN-ASSISTED:** Domain skill proposes field names, types, and constraints
based on industry conventions and known data models. RE skill verifies completeness.

**HUMAN-DRIVEN:** Ask per condition (start with C-01 Success, then others):

```
Questions for Layer 3 — Data
Working on condition: [C-ID] [description]

INPUTS
  - What data must the caller provide? List every field.
  - For each field: what type? (text, number, date, yes/no, list, file, UUID)
  - For each field: required or optional?
  - For each field: any constraints? (max length, allowed values, format)
  - Where does this data come from? (typed by user / from login / from another system)

OUTPUTS
  - What does the system return or show on success?
  - What does the system return or show on failure?
  - Are there any fields that are always present vs conditionally present?

SIDE-EFFECTS (what changes in the system)
  - Is a new record created? In which table/collection?
  - Is an existing record updated? Which fields change?
  - Is a notification or message sent? To whom? Via what channel?
  - Is an event published for other systems to react to?
  - Is any cache or counter updated?
```

**Output template — per condition:**
```
Condition: [C-ID description]

INPUT
  [field_name]   [type]   [required/optional]   [constraint]   [source]

OUTPUT
  [field_name]   [type]   [always/conditional]

SIDE-EFFECTS
  [type]: [description]
```

**Human review gate — Layer 3:**
```
Present the data spec for each condition:
  "Here is the data I have captured for each condition:
   [show per-condition data]
   Are any fields missing, wrong type, or have incorrect constraints?
   Type APPROVE to lock Layer 3, or tell me what to change."

Wait. Do not proceed to Layer 4 until human types APPROVE.
```

---

#### Layer 4 — Non-Functional

**Purpose:** Attach measurable quality thresholds to this story.
These feed into the sla block of domain-contract.yaml and k6 performance targets.

**DOMAIN-ASSISTED:** Domain skill proposes thresholds based on industry benchmarks
and known SLAs for this type of operation. RE skill checks: are these realistic?
are they measurable? do they match stakeholder expectations?

**HUMAN-DRIVEN:** Ask the human:

```
Questions for Layer 4 — Non-Functional
Working on story: [story name]

PERFORMANCE
  - How fast must this respond? (e.g. "under 2 seconds" — then ask: for 99% of requests?)
  - How many requests per second do you expect at peak? (helps size the system)

AVAILABILITY
  - How often can this be down? (e.g. "not more than 1 hour per month" = 99.9%)
  - Is there a time window where downtime is completely unacceptable?

CONSISTENCY
  - After this action succeeds, does the user expect to see the result immediately?
    (YES = strong consistency; small delay OK = eventual consistency)

DATA & COMPLIANCE
  - Does this story store or process personal information? (name, email, phone, ID)
  - Are there regulations that apply? (financial records, medical data, GDPR)
  - How long must this data be kept?

SECURITY
  - Who is allowed to perform this action? (authenticated users only? specific roles?)
  - Should there be a limit on how many times this can be called per minute?

RECOVERY
  - If the system crashes mid-operation, what data must not be lost?
  - How quickly must the system recover before this story works again?
```

**Output template:**
```
Story: [name]

Performance:    latency_p99_ms=[N]  latency_p50_ms=[N]  throughput_rps=[N]
Availability:   availability_pct=[N]
Consistency:    consistency_model=[strong|eventual|causal]
PII:            [true|false]  fields=[list if true]
Retention:      retention_policy=[duration]
Auth:           [none|jwt|api_key|mtls]
Recovery:       rpo_minutes=[N]  rto_minutes=[N]
```

**Human review gate — Layer 4:**
```
Present the NFR template:
  "Here are the quality thresholds I have captured:
   [show template]
   Do these match your expectations? Are any numbers wrong or missing?
   Type APPROVE to lock Layer 4, or tell me what to change."

Wait. Do not proceed to the gate until human types APPROVE.
```

---

#### Story Gate (end of loop iteration)

After all 4 layers are approved, run the completeness checklist:

```
STORY GATE — [story name]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Layer 1 — Backbone
  [ ] One actor, one goal, one measurable outcome
  [ ] Not two stories accidentally merged

Layer 2 — Conditions
  [ ] At least one Success condition
  [ ] At least one Exception condition (validation failure)
  [ ] Duplicate/idempotency condition present (if mutating operation)
  [ ] All external dependencies have a "dependency unavailable" condition
  [ ] All user roles considered

Layer 3 — Data
  [ ] Every input field named with type and required/optional
  [ ] Every output field named with type
  [ ] All side-effects listed (DB writes, events, downstream calls)
  [ ] No "TBD" or vague field descriptions remain

Layer 4 — NFR
  [ ] latency_p99_ms is a number (not "fast")
  [ ] availability_pct is a percentage (not "high")
  [ ] consistency_model is one of: strong | eventual | causal
  [ ] PII flag is true or false (never blank)
  [ ] retention_policy is set (even if "indefinite")

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
All checked → story COMPLETE. Present Story Specification Card below.
Any unchecked → return to that layer, fill in gap, re-run review gate.
```

---

#### Story Specification Card (output)

After gate passes, present this card to the human for final confirmation:

```markdown
## STORY: [name]

**Layer 1 — Backbone**
Actor:   [who]
Goal:    [what]
Outcome: [measurable end state]

**Layer 2 — Conditions**
| ID | Type | Situation | End State |
|---|---|---|---|
| C-01 | Success | ... | ... |

**Layer 3 — Data**
[per-condition data spec]

**Layer 4 — NFR**
[thresholds]

**Traceability**
Story Map ref: [task → release]
Feeds → domain-contract.yaml: api_contracts[operation-id]
Feeds → software-tester-design: TC-xxx through TC-xxx
```

Present the card and ask:
```
"This is the complete specification for [story name].
 Type APPROVE to accept and move to the next story,
 or tell me what to revise."
```

Only advance to the next story after APPROVE.

---

#### Elicitation Loop State Block

Maintain and display this block during Step 0.5:

```
ELICITATION LOOP — [Project name]
Mode: DOMAIN-ASSISTED | HUMAN-DRIVEN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ✅ [story name]    — all 4 layers APPROVED
  🔄 [story name]    — Layer 2 IN REVIEW
  ⬜ [story name]    — not started
  ⬜ [story name]    — not started
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⏸  Waiting for human APPROVE on Layer 2 — Conditions
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

Legend: `✅ APPROVED` · `🔄 IN REVIEW` · `🔁 REVISING` · `⬜ NOT STARTED`
