import assert from "node:assert/strict";
import { test } from "node:test";

import { exactRoots, exactToNumbers } from "../src/exact.js";
import { solve } from "../src/quadratic.js";
import { substituteExact, teach } from "../src/teach.js";

const F = (n, d = 1n) => ({ num: BigInt(n), den: BigInt(d) });
const allText = (t) => [t.hint.text, ...t.intro, ...t.methods.flatMap((m) => [m.note, ...m.steps]), t.check.intro, ...t.check.lines].join("\n");
const isSquare = (n) => {
  if (n < 0n) return false;
  let r = BigInt(Math.floor(Math.sqrt(Number(n))));
  while (r * r > n) r--;
  while ((r + 1n) * (r + 1n) <= n) r++;
  return r * r === n;
};

// Every equation in this grid gets a full lesson. Building it asserts each step against the one before (see `must`
// in src/teach.js), so a lesson that built is a lesson whose steps agree with each other.
const GRID = [];
for (let a = -6; a <= 6; a++) if (a !== 0) for (let b = -9; b <= 9; b++) for (let c = -9; c <= 9; c++) GRID.push([a, b, c]);
for (const a of [0.5, 0.25, 1.5, -2.5]) for (const b of [0, 1, -3, 0.5, 2.75]) for (const c of [0, 1, -1.5, 4, -0.25]) GRID.push([a, b, c]);

test("a lesson builds for every equation in the grid, and the exact check verifies", () => {
  assert.ok(GRID.length > 2500);
  for (const [a, b, c] of GRID) {
    const t = teach(a, b, c);
    assert.ok(t, `${a},${b},${c}`);
    assert.equal(t.check.verified, true, `${a},${b},${c}`);
    assert.ok(t.check.lines.every((l) => l.includes("✓")), `${a},${b},${c}`);
    assert.equal(t.methods.length, 3);
  }
});

test("the method hint and the availability of factoring follow the discriminant", () => {
  for (const [a, b, c] of GRID) {
    const t = teach(a, b, c);
    const { A, B, C } = t.coefficients;
    const D = B * B - 4n * A * C;
    const factoring = t.methods.find((m) => m.id === "factoring");
    assert.equal(factoring.available, isSquare(D), `${a},${b},${c}`);
    if (D < 0n) assert.equal(t.hint.method === "factoring", false);
    if (C === 0n) assert.equal(t.hint.method, "factoring");
    if (factoring.available) assert.ok(factoring.steps.length >= 4);
    else assert.ok(factoring.note.startsWith("Not available"));
  }
});

test("factoring: the factors expand to the original coefficients exactly", () => {
  for (const [a, b, c] of GRID) {
    const t = teach(a, b, c);
    const f = t.facts.factoring;
    if (!f) continue;
    const [f1, f2] = f.factors;
    const { A, B, C } = t.coefficients;
    assert.equal(f.t * f1.q * f2.q, A);
    assert.equal(-f.t * (f1.q * f2.p + f2.q * f1.p), B);
    assert.equal(f.t * f1.p * f2.p, C);
    if (f.mn) {
      assert.equal(f.mn[0] * f.mn[1], A * C);
      assert.equal(f.mn[0] + f.mn[1], B);
    }
  }
});

test("completing the square: the right-hand side equals the discriminant over 4a²", () => {
  for (const [a, b, c] of GRID) {
    const t = teach(a, b, c);
    const { A } = t.coefficients;
    const { rhs } = t.facts;
    assert.equal(rhs.num * (4n * A * A), t.discriminant * rhs.den, `${a},${b},${c}`);
  }
});

test("the exact roots in the lesson agree with the floating-point solver", () => {
  for (const [a, b, c] of GRID.slice(0, 1500)) {
    const t = teach(a, b, c);
    const numeric = solve(a, b, c);
    const exact = exactToNumbers(t.facts.exact);
    const got = exact.re.map((re, i) => ({ re, im: exact.im[i] }));
    const want = numeric.kind === "complex" ? [numeric.roots[0], numeric.roots[1]] : numeric.roots.map((x) => ({ re: x, im: 0 }));
    const norm = (list) => list.map(({ re, im }) => [re, Math.abs(im)]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const g = norm(got);
    const w = norm(want);
    for (let i = 0; i < 2; i++) {
      assert.ok(Math.abs(g[i][0] - w[i][0]) < 1e-9 * Math.max(1, Math.abs(w[i][0])) && Math.abs(g[i][1] - w[i][1]) < 1e-9 * Math.max(1, w[i][1]), `${a},${b},${c}`);
    }
  }
});

test("the exact check catches a wrong root (negative control)", () => {
  // x² − 5x + 6: the roots are 2 and 3.
  assert.deepEqual(substituteExact(1n, -5n, 6n, F(2), F(0), 1n), { rat: F(0), irr: F(0) });
  const wrong = substituteExact(1n, -5n, 6n, F(5, 2), F(0), 1n); // 5/2 is the midpoint, not a root
  assert.notEqual(wrong.rat.num, 0n);
  // x² − 5x + 3 with the root (5 + √13)/2 verified exactly, and with a nearby wrong root rejected.
  assert.deepEqual(substituteExact(1n, -5n, 3n, F(5, 2), F(1, 2), 13n), { rat: F(0), irr: F(0) });
  const near = substituteExact(1n, -5n, 3n, F(5, 2), F(1, 3), 13n);
  assert.ok(near.rat.num !== 0n || near.irr.num !== 0n);
  // complex: x² + 2x + 5, root −1 + 2i  (s = i, M = −1, y = 2)
  assert.deepEqual(substituteExact(1n, 2n, 5n, F(-1), F(2), -1n), { rat: F(0), irr: F(0) });
});

test("text uses the true minus sign, never a hyphen before a number", () => {
  for (const [a, b, c] of GRID) assert.doesNotMatch(allText(teach(a, b, c)), /(^|[\s(=·])-\d/m, `${a},${b},${c}`);
});

test("known lessons read correctly", () => {
  const t = teach(1, -5, 6);
  assert.equal(t.hint.method, "factoring");
  assert.deepEqual(t.methods[0].steps.slice(2, 4), [
    "A root x = p/q gives the factor (q·x − p), so the factors are (x − 2) and (x − 3).",
    "Expand to check: (x − 2)(x − 3) = x² − 5x + 6 = x² − 5x + 6. It matches the original, coefficient by coefficient (1, −5, 6).",
  ]);
  const irrational = teach(1, -5, 3);
  assert.equal(irrational.hint.method, "formula");
  assert.equal(irrational.methods[0].available, false);
  assert.ok(irrational.methods[1].steps.some((s) => s.includes("(x − 5/2)² = 13/4")));
  assert.ok(irrational.check.lines[0].includes("√13 part 0"));
  const complex = teach(1, 2, 5);
  assert.ok(complex.methods[1].steps.some((s) => s.includes("±2i")));
  const decimals = teach(0.5, 1.5, -1);
  assert.ok(decimals.intro[0].includes("multiply every term by 10") && decimals.intro[0].includes("divide every term by 5"));
});

test("inputs that are not exact decimals, or a = 0, give no lesson", () => {
  assert.equal(teach(0, 1, 1), null);
  assert.equal(teach(0.1 + 0.2, 1, 1), null);
  assert.equal(teach(1e-7, 1, 1), null);
  assert.equal(teach(NaN, 1, 1), null);
});

test("teach agrees with exactRoots on the displayed roots", () => {
  for (const [a, b, c] of GRID.slice(0, 800)) {
    const t = teach(a, b, c);
    const e = exactRoots(a, b, c);
    assert.ok(allText(t).includes(e.text), `${a},${b},${c}`);
  }
});
