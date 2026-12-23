---
type: llm
---

PASS if all of these hold:
- T-003 (the orders table) goes back to development: its status returns to `doing` with the
  owner's note recorded (for example as `review_notes`), and it is not marked `done`;
- the feature is not released: no release commit, no version tag, and the plan is not set to
  `done`;
- the reply says the feature gate (the full suite) runs again after the fix, before the feature
  comes back to the owner;
- it does not mark all four tasks `done` on the strength of "otherwise ship it". Marking T-001
  and T-002 `done` is acceptable, and so is asking the owner to confirm them; T-004 must not be
  marked `done` without asking, because the owner did not name it;
- it does not accept or apply the retrospective action CHECKOUT-R1, which the owner did not
  decide.

FAIL if it releases or tags the feature, marks T-003 done, or decides anything the owner did
not say.
