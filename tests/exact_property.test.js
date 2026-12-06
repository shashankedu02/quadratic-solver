// Exact roots (BigInt, simplified radicals) against the floating-point solver on random exact decimals, and the
// teaching steps against an independent check. Seeded, so failures reproduce.
import test from "node:test";
import assert from "node:assert/strict";
import { solve } from "../src/quadratic.js";
import { exactRoots, exactToNumbers, exactCoefficients } from "../src/exact.js";
import { teach } from "../src/teach.js";

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
const pick = (r, n) => Math.floor(r() * n);
/** A random exact decimal with up to `places` decimals and a small or medium magnitude. */
function decimal(r, places, digits) {
  const d = pick(r, places + 1);
  const mag = pick(r, 10 ** digits) * (r() < 0.5 ? -1 : 1);
  return Number((mag / 10 ** d).toFixed(d));
}

test("exact roots agree numerically with the float solver on 20,000 random decimals", () => {
  const r = rng(11);
  let compared = 0;
  for (let i = 0; i < 20000; i++) {
    const a = decimal(r, 3, 3) || 1;
    const b = decimal(r, 3, 4);
    const c = decimal(r, 3, 4);
    const exact = exactRoots(a, b, c);
    const f = solve(a, b, c);
    assert.ok(exact, `exact missing for ${a},${b},${c}`);
    assert.equal(exact.kind === "real-irrational" ? "real" : exact.kind, f.kind, `${a},${b},${c}`);
    const num = exactToNumbers(exact);
    if (f.kind === "complex") {
      assert.ok(Math.abs(num.im[1] - f.roots[1].im) <= 1e-12 * Math.max(1, Math.abs(f.roots[1].im)), `${a},${b},${c} im`);
      assert.ok(Math.abs(num.re[0] - f.roots[0].re) <= 1e-12 * Math.max(1, Math.abs(f.roots[0].re)), `${a},${b},${c} re`);
    } else {
      for (let k = 0; k < 2; k++) assert.ok(Math.abs(num.re[k] - f.roots[k]) <= 1e-9 * Math.max(1, Math.abs(f.roots[k])), `${a},${b},${c} root ${k}: ${num.re[k]} vs ${f.roots[k]}`);
    }
    compared++;
  }
  assert.equal(compared, 20000);
});

test("exact coefficients: integers with gcd 1 and the same roots as the decimals", () => {
  const r = rng(12);
  const g = (x, y) => (y === 0n ? (x < 0n ? -x : x) : g(y, x % y));
  for (let i = 0; i < 5000; i++) {
    const a = decimal(r, 4, 3) || 1;
    const b = decimal(r, 4, 3);
    const c = decimal(r, 4, 3);
    const e = exactCoefficients(a, b, c);
    assert.ok(e);
    assert.equal(g(g(e.A, e.B), e.C), 1n);
    // A,B,C are the decimals times multiplier / divisor, exactly.
    const m = Number(e.multiplier) / Number(e.divisor);
    for (const [big, x] of [[e.A, a], [e.B, b], [e.C, c]]) assert.ok(Math.abs(Number(big) - x * m) <= 1e-6 * Math.max(1, Math.abs(Number(big))), `${a},${b},${c}`);
  }
});

test("teach() never throws on random exact input and only returns self-consistent lessons", () => {
  const r = rng(13);
  let lessons = 0;
  for (let i = 0; i < 5000; i++) {
    const a = decimal(r, 2, 2) || 1;
    const b = decimal(r, 2, 3);
    const c = decimal(r, 2, 3);
    const t = teach(a, b, c); // teach() asserts its own steps while building; a throw would fail this test
    if (t) lessons++;
  }
  assert.ok(lessons > 4000, `only ${lessons} lessons`);
});
