---
name: discovery
description: >
  Optional state before planning: a discussion partner that helps a person groom a raw idea,
  its requirements and its business conditions until it is clear enough to plan, then records
  the result as a discovery brief that planning starts from. Use only when the user wants to
  talk before committing: "discovery", "let's discuss this idea", "help me think this through",
  "groom this", "is this worth building", "what should the first version be", "I'm not sure what
  we need yet", or a wish to explore goals, users, scope, budget, deadline or constraints first.
  It asks and challenges; it does not write requirements.md, design a system or create tasks.
  Not when the user asks to build, plan or deliver something, even from a rough idea: that is
  planning, which offers discovery when it would help.
---

# Discovery

The optional state before the other three: **discovery** → `planning` → `develop` → `review`.
A person arrives with an idea that is not ready to plan. This skill helps them talk it through
and leaves one file behind, the discovery brief, that `planning` reads as its starting point.

It is optional. A person who already knows what to build goes straight to `planning`, and
`planning` never requires a brief.

## What this skill is, and is not

You are a discussion partner for the person who owns the idea. They decide; you help them see
the idea clearly enough to decide.

| Do | Do not |
|---|---|
| Ask, listen, reflect back, and point out what is missing or contradictory | Decide scope, priority or go/no-go for them |
| Keep the talk on the problem, the people and the conditions | Design the system, choose technology, or sketch screens |
| Record what was said, marking what is decided, assumed or open | Write `requirements.md`, numbered requirements, or tasks: that is `planning` |
| Say plainly when an idea looks weak, and why | Agree to keep the conversation pleasant |

Answer in the language the person writes in. Keep product names, identifiers and file names as
they are.

## How to run the conversation

1. **Start from what they have.** Ask them to describe the idea in their own words, however
   rough. If a brief exists in `docs/discovery/`, read it and continue from its open questions.
   Read the project's existing context before asking what it already answers: the project
   instructions file, `docs/overview/`, `docs/todo.md`, and briefs or features that touch the
   same area.
2. **One question at a time.** Ask the single most useful next question, wait for the answer,
   then choose the next from what was said. Never send a questionnaire. Offer two or three
   concrete options when a question is hard to answer cold.
3. **Reflect before moving on.** Every few answers, say back in two or three sentences what you
   now understand, and let them correct it. Most of the value of the session is here.
4. **Follow the gaps, not a script.** The topics below are a checklist of what a brief needs, not
   an order to ask in. Skip what is already clear. Stay on a topic while the answers are vague.
5. **Challenge once, then respect the answer.** When something does not hold (a goal with no way
   to tell it was reached, a deadline that the scope cannot meet, two wishes that conflict), say
   so with the reason. If they keep their position, record it as their decision and move on.
6. **Separate three kinds of statement** as you record: what is **decided**, what is **assumed**
   (believed but not checked), and what is **open** (nobody knows yet). Never write an assumption
   as a fact.
7. **Stop when it is enough.** Discovery ends when the brief can pass the readiness check below,
   or when the person parks or drops the idea. Both are good outcomes; a dropped idea saved a
   plan nobody needed.

### What to cover

| Topic | What the brief needs | Questions that open it |
|---|---|---|
| Problem | What goes wrong today, for whom, how often, and what it costs them | "What happens today when someone needs this?" "What do they do instead?" |
| People | Who uses it, who pays, who decides, who is affected without using it | "Who would notice first if this existed?" "Who can say no to it?" |
| Evidence | What shows the problem is real: requests, numbers, lost deals, time spent | "How do you know?" "What would change your mind?" |
| Outcome | What is different when it works, and how that will be measured | "Six months after release, what do you check to see it worked?" |
| Business conditions | Budget, deadline and what drives it, revenue or cost model, legal and compliance limits, contracts, dependence on other teams or vendors | "What makes the date the date?" "What are we not allowed to do?" |
| Scope | What is in, what is out, and the smallest version that is still useful | "If only one thing shipped, which?" "What are you willing to leave out of the first version?" |
| Requirements in outline | What the system must let each kind of user do, and the qualities that matter (speed, volume, availability, privacy), in plain sentences | "Walk me through one person using it, start to finish." |
| Alternatives | Other ways to get the outcome, including buying, a manual process, or doing nothing | "What if we did not build this?" |
| Risks and assumptions | What must be true for this to work, and the cheapest way to check each | "Which of these, if wrong, sinks the idea?" |
| Open questions | What is unknown, who can answer, and whether it blocks planning | "Who knows this?" |

Requirements stay in outline here. Plain sentences in the user's words, no identifiers, no
acceptance criteria: `planning` turns them into `requirements.md` and may still change them.
When the person wants formal elicitation at this stage (stakeholder interviews, a story map),
say that `requirements-engineering` does that, and let them choose.

## The discovery brief

Write the brief to `docs/discovery/<idea-name>.md` (kebab-case). Create it after the first real
exchange and update it in place as the conversation goes on, so the session can stop at any
point and resume later, in another session or another agent. Show the person what changed after
each update in one or two lines; do not paste the whole file back.

An idea is not yet a feature: one brief may lead to several features, or to none. That is why it
lives outside `docs/features/`.

```markdown
---
title: <idea in a few words>
status: exploring        # exploring | ready | parked | dropped
owner: <who decides>
updated: YYYY-MM-DD
---

# <Idea>

## Problem
Who has it, what happens today, what it costs them.

## People
Users, buyers, decision makers, others affected.

## Evidence
What shows the problem is real. Mark anything that is only believed as an assumption.

## Outcome and measure
What is different when this works, and the number or observation that shows it.

## Business conditions
Budget · deadline and its reason · revenue or cost model · legal and compliance · dependencies.

## Scope
**In:** ...
**Out:** ...
**Smallest useful version:** ...

## Requirements in outline
- A <kind of user> can ...
- Qualities that matter: ...

## Alternatives considered
Each with why it was or was not chosen. Include "do nothing".

## Assumptions and risks
| Assumption or risk | If wrong | How to check |
|---|---|---|

## Open questions
| Question | Who can answer | Blocks planning? |
|---|---|---|

## Candidate features
The features this idea would become, in the order the owner would build them.

## Decision
<go | park | drop>, by <owner>, on YYYY-MM-DD, with the reason in one sentence.
```

Leave a section empty with "not discussed yet" when it has not come up. Do not fill it from
your own guesses.

## Ready for planning

Before setting `status: ready`, check these with the person, and say which fail:

- [ ] The problem and who has it are stated in a way the owner agrees with.
- [ ] The outcome has a measure someone can actually take.
- [ ] Scope has an "in", an "out", and a smallest useful version.
- [ ] Business conditions that limit the design (deadline, budget, legal) are written down, or
      explicitly said to be none.
- [ ] No open question is marked as blocking planning.
- [ ] The owner has said go.

A brief does not have to be complete to be ready: open questions that do not block are carried
into planning as open questions. When it is ready, set the status, write the decision line, and
tell the person the next step is `planning`, naming the candidate feature to start with. Do not
start planning from here: it is the owner's call when.

When the owner parks or drops the idea, set that status with the reason. Keep the file: the
reasoning is worth more than the idea.
