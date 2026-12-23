---
description: The larger-system route must end planning with a dev plan that development can run.
tags: [workflow, planning]
runs: 3
max_turns: 14
allowed_tools: [Read, Glob, Grep, Skill]
---
Do not write any files; answer in your reply with the content of the file you would write.

We are running the full delivery process for the "delivery tracking" feature of our logistics
platform, version v1.0. Phases 1, 2, 2.5 and 3 are approved:

- requirements.md: a customer sees where a parcel is (US-001); a dispatcher marks a parcel
  delivered (US-002).
- design.md: two services, `tracking` (Node.js, PostgreSQL) owned by one team and a React web
  app owned by another; the web app calls `GET /api/parcels/:id` and
  `POST /api/parcels/:id/delivered`; tracking publishes a `parcel.delivered` event.
- docs/contracts/domain-tracking.yaml: `implementation.skill: software-engineer-backend`.
- test-cases.md: TC-A-001 and TC-A-002 (the two endpoints), TC-I-001 (the event is published
  once), TC-C-001 (the parcel status component), TC-E-001 (a dispatcher marks a parcel delivered
  and the customer sees it).
- docs/overview/tech-stack.md is decided.

Do Phase 4 now: the task breakdown.
