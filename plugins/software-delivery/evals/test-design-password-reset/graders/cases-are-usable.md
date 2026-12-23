---
type: llm
---

PASS if all of these hold:
- every test case has its own identifier that starts with `TC-`, with steps or inputs and an
  expected result;
- the boundaries in the request are covered on both sides: link age around 30 minutes, password
  length around 12 and around 64, and the 5th versus 6th request in an hour;
- a second use of the same reset link is covered;
- the reply contains no executable test code.

FAIL if any of those is missing, or if the reply only describes what should be tested in prose
without separate cases.
