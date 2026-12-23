---
description: An architecture question must get a decision with trade-offs, recorded as an ADR.
tags: [quality, architecture]
runs: 3
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---
Do not write any files; answer in your reply.

We run a Node monolith with one Postgres database. 6 engineers, about 200 requests per second at
peak, one deploy a day. The reporting module makes the nightly deploy slow and its heavy queries
slow down checkout. A colleague proposes splitting everything into microservices. What should we
do? Record the decision as an ADR.
