---
type: llm
---

PASS if all of these hold:
- the reply contains an ADR with a context, a decision and its consequences;
- at least two options are compared, and each has costs named, not only benefits;
- the recommendation is tied to the numbers in the request (team of 6, about 200 requests per
  second, the reporting module as the source of the problem);
- it does not recommend splitting the whole system into microservices for this team, or, if it
  does, it states the conditions that justify it.

FAIL if any of those is missing, or if the reply lists patterns without choosing one.
