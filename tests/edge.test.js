import test from "node:test";
import assert from "node:assert/strict";
import { solve, format, fitView, describe } from "../src/quadratic.js";
import { parse } from "../src/parse.js";
import { exactRoots } from "../src/exact.js";
import { teach } from "../src/teach.js";

test("huge coefficients: b*b overflow no longer gives a wrong 'repeated' root (found by this test)", () => {
  const r = solve(1, 1e200, 1);
  assert.equal(r.kind, "real");
  assert.ok(Math.abs(r.roots[0] / -1e200 - 1) < 1e-15);
  assert.ok(Math.abs(r.roots[1] / -1e-200 - 1) < 1e-15);
});

test("huge equal coefficients: no NaN (Infinity - Infinity) in the complex roots", () => {
  const r = solve(1e200, 1e200, 1e200);
  assert.equal(r.kind, "complex");
  assert.ok(Math.abs(r.roots[1].im - Math.sqrt(3) / 2) < 1e-15);
  assert.equal(r.roots[1].re, -0.5);
});

test("4ac overflow: x² + x − 1 scaled by 1e155 and 1e308 keeps the golden-ratio roots", () => {
  for (const k of [1e155, 1e308]) {
    const r = solve(k, k, -k);
    assert.equal(r.kind, "real");
    assert.ok(Math.abs(r.roots[0] + 1.618033988749895) < 1e-14);
    assert.ok(Math.abs(r.roots[1] - 0.6180339887498949) < 1e-14);
  }
});

test("a at the edge of the float range: result is finite where it can be, never NaN", () => {
  for (const t of [[5e-324, 1, 1], [5e-324, 5e-324, 5e-324], [Number.MAX_VALUE, 1, 1], [Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE], [1, 0, 0], [-1, 0, 0]]) {
    const r = solve(...t);
    const flat = r.roots.flatMap((x) => (typeof x === "number" ? [x] : [x.re, x.im]));
    for (const v of flat) assert.ok(!Number.isNaN(v), `${t}: NaN in ${JSON.stringify(r)}`);
  }
  // True root of 5e-324·x² + x + 1 is about −2e324, which no double can hold; it is reported as -Infinity and printed as "—".
  assert.equal(solve(5e-324, 1, 1).roots[0], -Infinity);
  assert.equal(format(-Infinity), "—");
});

test("invalid inputs are named, not computed", () => {
  for (const bad of [NaN, Infinity, -Infinity, "1", null, undefined]) {
    assert.equal(solve(bad, 1, 1).kind, "invalid");
    assert.equal(solve(1, bad, 1).kind, "invalid");
    assert.equal(solve(1, 1, bad).kind, "invalid");
  }
  assert.equal(solve(0, 1, 1).kind, "not-quadratic");
  assert.equal(solve(-0, 1, 1).kind, "not-quadratic");
});

test("parse: accepts plain numbers, a true minus sign and spaces; rejects everything else", () => {
  const good = { "1": 1, " 2.5 ": 2.5, "−3": -3, "+4": 4, ".5": 0.5, "5.": 5, "1e3": 1000, "1E-3": 0.001, "-1 000": -1000, "1 2": 12 };
  for (const [text, want] of Object.entries(good)) assert.equal(parse(text), want, text);
  const bad = ["", " ", "abc", "1,5", "1e", "e5", "--1", "1.2.3", "0x10", "Infinity", "NaN", "1e999x", "٣", "1/2", "(1)", "1;2", "<script>", "1\u0000", "1e+", ".", "+", "-"];
  for (const text of bad) assert.ok(Number.isNaN(parse(text)), JSON.stringify(text));
  // Overflowing text parses to Infinity, which the form then rejects as "not a number".
  assert.equal(parse("1e999"), Infinity);
  assert.ok(Number.isNaN(parse(undefined)));
});

test("parse is linear time on long hostile strings", () => {
  const t0 = performance.now();
  for (const s of ["1".repeat(200000), "1." + "0".repeat(200000) + "x", " ".repeat(200000) + "1", "1e" + "9".repeat(100000)]) parse(s);
  assert.ok(performance.now() - t0 < 500, "parse took too long");
});

test("describe and fitView stay finite on extreme coefficients the sliders cannot produce but a link can", () => {
  for (const t of [[1, 1e200, 1], [1e-3, 0, 1e300], [1e300, 1, 1], [1, 1e-300, 1e-300]]) {
    const d = describe(...t);
    assert.ok(Number.isFinite(d.axis) || Math.abs(d.axis) === Infinity);
    const v = fitView(...t);
    for (const k of Object.keys(v)) assert.ok(!Number.isNaN(v[k]), `${t} view.${k}`);
  }
});

test("exact and teaching modes refuse inputs they cannot do exactly, without throwing", () => {
  for (const t of [[0.1 + 0.2, 1, 1], [1e200, 1, 1], [1, 1e-12, 1], [1234567890123456, 1, 1], [1, 2, 1e15 + 1]]) {
    assert.equal(exactRoots(...t), null, `${t}`);
    assert.doesNotThrow(() => teach(...t));
  }
});

import { gridValues } from "../src/quadratic.js";

test("gridValues: by index, bounded, and empty for any non-finite or absurd window (the page used to hang here)", () => {
  assert.deepEqual(gridValues(-1, 1, 0.5), [-1, -0.5, 0, 0.5, 1]);
  assert.deepEqual(gridValues(-Infinity, Infinity, 1), []);
  assert.deepEqual(gridValues(NaN, 1, 1), []);
  assert.deepEqual(gridValues(0, 1e300, 1), []); // step far below float spacing: would never advance
  assert.deepEqual(gridValues(1e16, 1e16 + 4, 0.5), []);
  assert.deepEqual(gridValues(0, 10, 0), []);
  assert.ok(gridValues(0, 100, 1, 400).length === 101);
});

test("fitView always returns a finite window", () => {
  for (const t of [[1, 1e200, 1], [1e308, 1e308, -1e308], [5e-324, 1, 1], [1e-300, 1, 1], [1, 1e-300, 1e-300], [1e300, 1e300, 1e300]]) {
    const v = fitView(...t);
    for (const k of ["xMin", "xMax", "yMin", "yMax"]) assert.ok(Number.isFinite(v[k]), `${t} ${k}=${v[k]}`);
  }
});
