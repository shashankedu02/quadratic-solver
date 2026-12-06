import assert from "node:assert/strict";
import { test } from "node:test";

import { naive, smallRootReference, table } from "../scripts/precision.js";

// These are the numbers printed in docs/PRECISION.md. IEEE-754 double arithmetic is deterministic, so they are exact.
test("the textbook formula loses the small root as b grows (numbers quoted in docs/PRECISION.md)", () => {
  const rows = table();
  assert.equal(rows[0].naive.toExponential(6), "-1.000000e-4");
  assert.ok(rows[0].naiveRelError > 1e-9 && rows[0].naiveRelError < 1.2e-9);
  assert.equal(rows[1].naive.toExponential(6), "-1.000008e-6");
  assert.equal(rows[2].naive.toExponential(6), "-7.450581e-9");
  assert.ok(rows[2].naiveRelError > 0.25 && rows[2].naiveRelError < 0.26);
  assert.equal(rows[3].naive, 0);
  assert.equal(rows[3].naiveRelError, 1);
});

test("the stable form stays within a few units in the last place for every b", () => {
  for (const row of table([1e2, 1e4, 1e6, 1e8, 1e10, 1e12])) {
    assert.ok(row.stableRelError <= 1e-15, `b=${row.b}: ${row.stableRelError}`);
  }
});

test("the reference value is independent of the solver (series, not solve())", () => {
  assert.equal(smallRootReference(1e8), -(1 / 1e8) * (1 + 1e-16 + 2e-32 + 5e-48));
  assert.equal(naive(1, 1e8, 1).length, 2);
});
