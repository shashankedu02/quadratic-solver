import assert from "node:assert/strict";
import { test } from "node:test";

import { exactRoots, exactToNumbers, simplifyRadical } from "../src/exact.js";
import { solve } from "../src/quadratic.js";

const text = (a, b, c) => {
  const r = exactRoots(a, b, c);
  return r && { kind: r.kind, text: r.text, roots: r.roots };
};

test("rational roots: integers and fractions", () => {
  assert.deepEqual(text(1, -5, 6), { kind: "real", text: "2 and 3", roots: ["2", "3"] });
  assert.deepEqual(text(2, 3, -2), { kind: "real", text: "−2 and 1/2", roots: ["−2", "1/2"] });
  assert.deepEqual(text(4, 4, -3), { kind: "real", text: "−3/2 and 1/2", roots: ["−3/2", "1/2"] });
  assert.deepEqual(text(6, -5, 1), { kind: "real", text: "1/3 and 1/2", roots: ["1/3", "1/2"] });
});

test("repeated root", () => {
  assert.equal(exactRoots(1, -4, 4).text, "2");
  assert.equal(exactRoots(4, 4, 1).text, "−1/2");
  assert.equal(exactRoots(3, 0, 0).text, "0");
});

test("irrational roots keep the radical, simplified", () => {
  assert.equal(exactRoots(1, -5, 3).text, "(5 ± √13) / 2");
  assert.equal(exactRoots(1, 1, -1).text, "(−1 ± √5) / 2");
  assert.equal(exactRoots(1, 0, -8).text, "±2√2");
  assert.equal(exactRoots(4, 0, -12).text, "±√3");
  assert.equal(exactRoots(6, -3, -12).text, "(1 ± √33) / 4");
  assert.deepEqual(exactRoots(1, -5, 3).roots, ["(5 − √13) / 2", "(5 + √13) / 2"]);
});

test("complex roots", () => {
  assert.equal(exactRoots(1, 2, 5).text, "−1 ± 2i");
  assert.equal(exactRoots(1, 0, 1).text, "±i");
  assert.equal(exactRoots(1, 2, 3).text, "−1 ± i√2");
  assert.equal(exactRoots(1, 0, 8).text, "±2i√2");
  assert.equal(exactRoots(2, -2, 1).text, "(1 ± i) / 2");
});

test("exact decimals are scaled, not rounded", () => {
  assert.equal(exactRoots(0.5, -1.5, 1).text, "1 and 2");
  assert.equal(exactRoots(1, 0.1, 0.2).text, "(−1 ± i√79) / 20");
  assert.equal(exactRoots(0.25, 0, -1).text, "−2 and 2");
});

test("inputs that are not exact decimals fall back to null", () => {
  assert.equal(exactRoots(0.1 + 0.2, 1, 1), null); // 0.30000000000000004
  assert.equal(exactRoots(1e21, 1, 1), null);
  assert.equal(exactRoots(1e-7, 1, 1), null);
  assert.equal(exactRoots(Number.NaN, 1, 1), null);
  assert.equal(exactRoots(Infinity, 1, 1), null);
  assert.equal(exactRoots(0, 1, 1), null);
  assert.equal(exactRoots("1", 1, 1), null);
  assert.equal(exactRoots(1, 0.1234567891, 1), null); // more than 9 decimals
  assert.equal(exactRoots(1234567890123456, 1, 1), null); // more than 15 digits
});

test("large integer coefficients are exact (BigInt)", () => {
  // a = 1, b = −(10¹⁴ + 1), c = 10¹⁴ has roots 1 and 10¹⁴; floating point cannot be trusted at this size, BigInt can.
  const r = exactRoots(1, -(10 ** 14 + 1), 10 ** 14);
  assert.deepEqual(r.roots, ["1", "100000000000000"]);
});

test("simplifyRadical", () => {
  assert.deepEqual(simplifyRadical(8n), { k: 2n, m: 2n, squarefree: true });
  assert.deepEqual(simplifyRadical(72n), { k: 6n, m: 2n, squarefree: true });
  assert.deepEqual(simplifyRadical(49n), { k: 7n, m: 1n, squarefree: true });
  assert.deepEqual(simplifyRadical(13n), { k: 1n, m: 13n, squarefree: true });
  // A square factor made of a prime above the trial limit cannot be extracted; the result is still correct but is flagged.
  const n = 1000003n * 1000003n * 5n;
  const big = simplifyRadical(n);
  assert.equal(big.k * big.k * big.m, n);
  assert.equal(big.squarefree, false);
});

// ---------- agreement with the floating-point solver, on many generated equations ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

test("exact roots agree with the numeric solver on 3000 generated integer equations", () => {
  const next = rng(20261206);
  let exactCount = 0;
  for (let i = 0; i < 3000; i++) {
    const pick = () => Math.floor(next() * 401) - 200;
    let a = pick();
    if (a === 0) a = 1;
    const b = pick();
    const c = pick();
    const exact = exactRoots(a, b, c);
    assert.ok(exact, `${a},${b},${c}`);
    exactCount++;
    const numeric = solve(a, b, c);
    const values = exactToNumbers(exact);
    if (numeric.kind === "complex") {
      assert.equal(exact.kind, "complex");
      assert.ok(Math.abs(values.re[0] - numeric.roots[0].re) <= 1e-9 * Math.max(1, Math.abs(numeric.roots[0].re)), `${a},${b},${c} re`);
      assert.ok(Math.abs(values.im[1] - numeric.roots[1].im) <= 1e-9 * Math.max(1, Math.abs(numeric.roots[1].im)), `${a},${b},${c} im`);
    } else {
      const got = [...values.re].sort((x, y) => x - y);
      numeric.roots.forEach((root, k) => assert.ok(Math.abs(got[k] - root) <= 1e-9 * Math.max(1, Math.abs(root)), `${a},${b},${c}: ${got[k]} vs ${root}`));
    }
  }
  assert.equal(exactCount, 3000);
});

test("exact Vieta identities hold in exact arithmetic (sum = −b/a, product = c/a)", () => {
  const next = rng(77);
  for (let i = 0; i < 1500; i++) {
    const pick = () => Math.floor(next() * 61) - 30;
    let a = pick();
    if (a === 0) a = 2;
    const b = pick();
    const c = pick();
    const r = exactRoots(a, b, c);
    // real part = −b / 2a exactly
    assert.equal(r.re.num * BigInt(2 * a), -BigInt(b) * r.re.den, `${a},${b},${c} real part`);
    if (r.im) {
      // (re + s)(re − s) = re² − s²·m for real, re² + s²·m for complex; must equal c/a
      const { coef, radicand, den } = r.im;
      const sq = coef * coef * radicand; // s² = sq / den²
      const sign = r.kind === "complex" ? 1n : -1n;
      // re² + sign·s²  =  (re.num²·den² + sign·sq·re.den²) / (re.den²·den²)   must equal c / a
      const lhsNum = r.re.num * r.re.num * den * den + sign * sq * r.re.den * r.re.den;
      const lhsDen = r.re.den * r.re.den * den * den;
      assert.equal(lhsNum * BigInt(a), BigInt(c) * lhsDen, `${a},${b},${c} product`);
    } else {
      assert.equal(r.kind, "repeated");
    }
  }
});

test("a simplified radical is square-free: no square factor remains in any generated case", () => {
  const next = rng(5);
  for (let i = 0; i < 1000; i++) {
    const pick = () => Math.floor(next() * 2001) - 1000;
    const a = pick() || 1;
    const r = exactRoots(a, pick(), pick());
    if (r.im && r.im.radicand !== 1n) {
      assert.equal(r.squarefree, true);
      for (let p = 2n; p * p <= r.im.radicand; p++) assert.notEqual(r.im.radicand % (p * p), 0n, `${r.im.radicand} has factor ${p}²`);
    }
  }
});
