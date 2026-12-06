// Property tests: the floating-point solver against exact BigInt arithmetic (60 digits), on seeded random coefficients
// spanning many magnitudes. Seeds are fixed so a failure is reproducible; change SEED to explore.
import test from "node:test";
import assert from "node:assert/strict";
import { solve, ZERO_TOLERANCE } from "../src/quadratic.js";

const SEED = 20261206;
const S = 10n ** 60n;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

function isqrt(n) {
  if (n < 2n) return n;
  let x = 1n << BigInt((n.toString(2).length + 1) >> 1);
  for (;;) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

/** Random integer with a random number of digits (1..maxDigits) and sign; never 0 when nonzero is set. */
function randInt(r, maxDigits, nonzero) {
  const digits = 1 + Math.floor(r() * maxDigits);
  let v = BigInt(Math.floor(r() * 10 ** Math.min(digits, 15)));
  if (nonzero && v === 0n) v = 1n;
  return r() < 0.5 ? -v : v;
}

const asNum = (scaled) => Number(scaled) / 1e60;
const relErr = (got, want) => (want === 0 ? Math.abs(got) : Math.abs(got - want) / Math.abs(want));

function exactReal(A, B, C) {
  const D = B * B - 4n * C * A;
  const root = isqrt(D * S * S);
  const x = [(-B * S + root) / (2n * A), (-B * S - root) / (2n * A)].map(asNum).sort((p, q) => p - q);
  return { D, x };
}

test("real roots match 60-digit exact roots within 1e-14 relative error (20,000 cases)", () => {
  const r = rng(SEED);
  let checked = 0;
  let worst = 0;
  for (let i = 0; i < 20000; i++) {
    const A = randInt(r, 9, true);
    const B = randInt(r, 9, false);
    const C = randInt(r, 9, false);
    const { D, x } = exactReal(A, B, C);
    if (D <= 0n) continue;
    const got = solve(Number(A), Number(B), Number(C));
    // Nearly-repeated roots are reported as repeated by design (see the tolerance test below).
    if (got.kind === "repeated") continue;
    assert.equal(got.kind, "real", `${A},${B},${C}`);
    for (let k = 0; k < 2; k++) {
      const e = relErr(got.roots[k], x[k]);
      worst = Math.max(worst, e);
      assert.ok(e < 1e-14, `a=${A} b=${B} c=${C} root ${k}: got ${got.roots[k]} want ${x[k]} (rel ${e})`);
    }
    checked++;
  }
  assert.ok(checked > 8000, `only ${checked} usable cases`);
  console.log(`# real: ${checked} cases checked, worst relative error ${worst.toExponential(2)}`);
});

test("complex roots match exactly: real part and imaginary part (10,000 cases)", () => {
  const r = rng(SEED + 1);
  let checked = 0;
  for (let i = 0; i < 10000; i++) {
    const A = randInt(r, 9, true);
    const B = randInt(r, 9, false);
    const C = randInt(r, 9, false);
    const D = B * B - 4n * A * C;
    if (D >= 0n) continue;
    const got = solve(Number(A), Number(B), Number(C));
    if (got.kind === "repeated") continue;
    assert.equal(got.kind, "complex");
    const re = asNum((-B * S) / (2n * A));
    const absA = A < 0n ? -A : A;
    const im = asNum((isqrt(-D * S * S)) / (2n * absA));
    assert.ok(relErr(got.roots[1].im, im) < 1e-14, `a=${A} b=${B} c=${C} im`);
    assert.ok(relErr(got.roots[1].re, re) < 1e-14 || Math.abs(got.roots[1].re - re) < 1e-300, `a=${A} b=${B} c=${C} re`);
    assert.equal(got.roots[0].im, -got.roots[1].im);
    checked++;
  }
  console.log(`# complex: ${checked} cases checked`);
  assert.ok(checked > 1500, `only ${checked}`);
});

test("kind agrees with the exact discriminant, except inside the documented 1e-12 tolerance", () => {
  const r = rng(SEED + 2);
  for (let i = 0; i < 20000; i++) {
    const A = randInt(r, 9, true);
    const B = randInt(r, 9, false);
    const C = randInt(r, 9, false);
    const D = B * B - 4n * A * C;
    const got = solve(Number(A), Number(B), Number(C));
    const scale = Number(B * B) > Math.abs(Number(4n * A * C)) ? Number(B * B) : Math.abs(Number(4n * A * C));
    if (D === 0n) assert.equal(got.kind, "repeated", `exact zero must be repeated: ${A},${B},${C}`);
    else if (got.kind === "repeated") assert.ok(Math.abs(Number(D)) <= ZERO_TOLERANCE * scale * 1.0001, `repeated reported but D=${D} is outside tolerance: ${A},${B},${C}`);
    else assert.equal(got.kind, D > 0n ? "real" : "complex", `${A},${B},${C}`);
  }
});

test("Vieta: product of roots is c/a (relative 1e-13), real case", () => {
  const r = rng(SEED + 3);
  let checked = 0;
  for (let i = 0; i < 10000; i++) {
    const a = Number(randInt(r, 8, true));
    const b = Number(randInt(r, 8, false));
    const c = Number(randInt(r, 8, true));
    const got = solve(a, b, c);
    if (got.kind !== "real") continue;
    const [x1, x2] = got.roots;
    assert.ok(relErr(x1 * x2, c / a) < 1e-13, `product ${a},${b},${c}`);
    checked++;
  }
  assert.ok(checked > 2000);
});

test("scaling all coefficients by a power of two never changes the roots (exact in binary)", () => {
  const r = rng(SEED + 4);
  for (let i = 0; i < 5000; i++) {
    const a = Number(randInt(r, 6, true));
    const b = Number(randInt(r, 6, false));
    const c = Number(randInt(r, 6, false));
    const k = 2 ** (Math.floor(r() * 40) - 20);
    const p = solve(a, b, c);
    const q = solve(a * k, b * k, c * k);
    assert.equal(q.kind, p.kind);
    if (p.kind === "real" || p.kind === "repeated") assert.deepEqual(q.roots, p.roots);
  }
});
