// Teaching mode: worked solutions by factoring, completing the square and the quadratic formula, plus an EXACT check.
// Pure functions, no DOM. Works for coefficients that are exact short decimals (the same rule as exact.js); returns null otherwise.
//
// Every number in a step is computed here with exact fractions (BigInt). Each step that restates the previous one is asserted
// against it while the lesson is built (`must`), so a step that did not equal the one before cannot be shown: it throws, and the
// tests build lessons for thousands of equations to prove it never does. The final check substitutes each root into
// a·x² + b·x + c using exact arithmetic in Q(s), s² = M, so "= 0" is a proof for the displayed root, not a rounding.

import { abs, exactCoefficients, exactRoots, frac, fracText, signed, simplifyRadical } from "./exact.js";

const F = (n, d = 1n) => frac(BigInt(n), BigInt(d));
const add = (x, y) => frac(x.num * y.den + y.num * x.den, x.den * y.den);
const sub = (x, y) => frac(x.num * y.den - y.num * x.den, x.den * y.den);
const mul = (x, y) => frac(x.num * y.num, x.den * y.den);
const div = (x, y) => frac(x.num * y.den, x.den * y.num);
const neg = (x) => frac(-x.num, x.den);
const eq = (x, y) => x.num * y.den === y.num * x.den;
const isZero = (x) => x.num === 0n;
const T = fracText;
const S = signed;

/** Fail loudly if a step does not equal what it should. Lessons are built only from checked steps. */
function must(condition, message) {
  if (!condition) throw new Error(`teach: step does not hold: ${message}`);
}

/** "3x²", "−x", "5": one term with its sign attached, for building polynomials. */
function polyText(A, B, C) {
  const parts = [];
  const push = (coef, suffix) => {
    if (coef === 0n) return;
    const magnitude = abs(coef) === 1n && suffix ? "" : String(abs(coef));
    const body = `${magnitude}${suffix}`;
    if (!parts.length) parts.push(`${coef < 0n ? "−" : ""}${body}`);
    else parts.push(`${coef < 0n ? "−" : "+"} ${body}`);
  };
  push(A, "x²");
  push(B, "x");
  push(C, "");
  return parts.join(" ") || "0";
}

/** A fraction as one coefficient in front of a symbol: "(3/2)x", "−x", "5x". */
function coefficientText(f, suffix = "") {
  if (f.den === 1n) {
    const m = abs(f.num) === 1n && suffix ? "" : String(abs(f.num));
    return `${f.num < 0n ? "−" : ""}${m}${suffix}`;
  }
  return `${f.num < 0n ? "−" : ""}(${abs(f.num)}/${f.den})${suffix}`;
}

/** x² + px + q written with signs, for fractions p and q, leaving out terms that are 0. */
function monicText(p, q) {
  const absF = (f) => frac(abs(f.num), f.den);
  const parts = ["x²"];
  if (!isZero(p)) parts.push(`${p.num < 0n ? "−" : "+"} ${coefficientText(absF(p), "x")}`);
  if (!isZero(q)) parts.push(`${q.num < 0n ? "−" : "+"} ${T(absF(q))}`);
  return parts.join(" ");
}

/** "x + 3/2" or "x − 1/2" or just "x". */
function xPlus(f) {
  if (isZero(f)) return "x";
  return `x ${f.num < 0n ? "−" : "+"} ${T(frac(abs(f.num), f.den))}`;
}

/** Parenthesise a negative number: 3 → "3", −3 → "(−3)". */
const paren = (n) => (n < 0n ? `(${signed(n)})` : String(n));

/** k√m with the √ dropped when m = 1, and k dropped when it is 1 in front of a root. */
const radicalText = (k, m, unit = "") => {
  if (m === 1n) return unit ? (k === 1n ? unit : `${k}${unit}`) : String(k);
  return `${k === 1n ? "" : k}${unit}√${m}`;
};

/**
 * Exact value of A·r² + B·r + C for r = x0 + y·s, where s² = M, as { rat, irr } meaning rat + irr·s (both exact fractions).
 * r² = (x0² + M·y²) + 2·x0·y·s. If M = 1 then s = 1 and the two parts are added into rat.
 */
export function substituteExact(A, B, C, x0, y, M) {
  const rat = add(add(mul(F(A), add(mul(x0, x0), mul(F(M), mul(y, y)))), mul(F(B), x0)), F(C));
  const irr = add(mul(F(A), mul(F(2), mul(x0, y))), mul(F(B), y));
  return M === 1n ? { rat: add(rat, irr), irr: F(0) } : { rat, irr };
}

export function teach(a, b, c) {
  const coefficients = exactCoefficients(a, b, c);
  if (!coefficients) return null;
  const { A, B, C, multiplier, divisor } = coefficients;
  const exact = exactRoots(a, b, c);
  if (!exact) return null;
  const D = B * B - 4n * A * C;
  must(D === exact.discriminant, "discriminant agrees with exactRoots");
  const twoA = 2n * A;
  const sign = D === 0n ? "zero" : D > 0n ? "positive" : "negative";
  const { k, m } = D === 0n ? { k: 0n, m: 1n } : simplifyRadical(abs(D));
  const perfectSquare = D >= 0n && (D === 0n || m === 1n);

  const intro = [];
  if (multiplier !== 1n || divisor !== 1n) {
    const how = [];
    if (multiplier !== 1n) how.push(`multiply every term by ${multiplier} to clear the decimals`);
    if (divisor !== 1n) how.push(`divide every term by ${divisor}, their common factor`);
    intro.push(`Make the coefficients whole numbers with no common factor: ${how.join(", then ")}. The roots do not change. Now a = ${S(A)}, b = ${S(B)}, c = ${S(C)}: ${polyText(A, B, C)} = 0.`);
  }

  // ---------------------------------------------------------------- which method fits
  let hint;
  if (C === 0n) hint = { method: "factoring", text: "c = 0, so x is a common factor: factoring is the quickest way." };
  else if (B === 0n && D > 0n && perfectSquare) hint = { method: "square-root", text: "b = 0 and −c/a is a perfect square: isolate x² and take square roots (or factor as a difference of squares)." };
  else if (B === 0n) hint = { method: "square-root", text: "b = 0: isolate x² and take square roots. Completing the square is that method already." };
  else if (D < 0n) hint = { method: "formula", text: "Δ < 0: there are no real roots, so factoring over the real numbers is not possible. Use the formula or complete the square; both give complex roots." };
  else if (perfectSquare) hint = { method: "factoring", text: `Δ = ${S(D)} is a perfect square, so the roots are rational and the quadratic factors into whole-number brackets.` };
  else hint = { method: "formula", text: `Δ = ${S(D)} is not a perfect square, so the roots are irrational and the quadratic does not factor over whole numbers. Use the formula or complete the square.` };

  // ---------------------------------------------------------------- factoring
  const factoring = { id: "factoring", title: "Factoring", available: false, note: "", steps: [] };
  let factorFacts = null;
  if (!perfectSquare) {
    factoring.note = D < 0n ? "Not available: Δ < 0, so there are no real roots to build factors from." : "Not available: Δ is not a perfect square, so the roots are not rational.";
  } else {
    factoring.available = true;
    const r1 = frac(-B - k, twoA);
    const r2 = frac(-B + k, twoA);
    must(eq(add(r1, r2), F(-B, A)) && eq(mul(r1, r2), F(C, A)), "roots sum to −b/a and multiply to c/a");
    factoring.steps.push(`Δ = b² − 4ac = ${paren(B)}² − 4·${paren(A)}·${paren(C)} = ${S(D)}${D === 0n ? "" : ` = ${k}²`}, a perfect square, so the roots are rational: x = ${T(r1)} and x = ${T(r2)}.`);
    let mn = null;
    if (A * C !== 0n && D > 0n) {
      const mm = (B - k) / 2n;
      const nn = (B + k) / 2n;
      must(mm * nn === A * C && mm + nn === B, "m·n = ac and m + n = b");
      mn = [mm, nn];
      factoring.steps.push(`Check the "ac method": a·c = ${S(A * C)}. The numbers ${S(mm)} and ${S(nn)} multiply to ${S(mm * nn)} and add to ${S(mm + nn)}, which is b = ${S(B)}.`);
    }
    // a root p/q gives the factor (q·x − p)
    const factor = (r) => ({ q: r.den, p: r.num });
    const f1 = factor(r1);
    const f2 = factor(r2);
    const lead = f1.q * f2.q;
    const middle = -(f1.q * f2.p + f2.q * f1.p);
    const last = f1.p * f2.p;
    // Gauss's lemma: the coefficients have no common factor, so the product of the primitive factors equals ±(A, B, C).
    const t = A / lead;
    must(A % lead === 0n && t * lead === A && t * middle === B && t * last === C, "t·(q₁x − p₁)(q₂x − p₂) = ax² + bx + c");
    const factorText = (f) => (f.p === 0n ? `${f.q === 1n ? "x" : `${f.q}x`}` : `${f.q === 1n ? "x" : `${f.q}x`} ${f.p > 0n ? "−" : "+"} ${abs(f.p)}`);
    factoring.steps.push(`A root x = p/q gives the factor (q·x − p), so the factors are (${factorText(f1)}) and (${factorText(f2)})${t === 1n ? "" : `, with the constant ${S(t)} in front`}.`);
    const product = `(${factorText(f1)})(${factorText(f2)})`;
    const expanded = polyText(lead, middle, last);
    factoring.steps.push(`Expand to check: ${t === 1n ? "" : `${S(t)}·`}${product} = ${t === 1n ? "" : `${S(t)}·(`}${expanded}${t === 1n ? "" : ")"} = ${polyText(A, B, C)}. It matches the original, coefficient by coefficient (${S(A)}, ${S(B)}, ${S(C)}).`);
    factoring.steps.push(D === 0n ? `Set the factor to 0: x = ${T(r1)} (a repeated root, because both factors are the same).` : `Set each factor to 0: x = ${T(r1)} or x = ${T(r2)}.`);
    factorFacts = { r1, r2, mn, factors: [f1, f2], t };
  }

  // ---------------------------------------------------------------- completing the square
  const square = { id: "completing-square", title: "Completing the square", available: true, note: "", steps: [] };
  const p = F(B, A);
  const q = F(C, A);
  square.steps.push(`${A === 1n ? "a is already 1. " : `Divide every term by a = ${S(A)}: `}${monicText(p, q)} = 0.`);
  square.steps.push(`Move the constant to the right: ${monicText(p, F(0))} = ${T(neg(q))}.`);
  const half = div(p, F(2));
  const halfSquared = mul(half, half);
  const rhs = add(neg(q), halfSquared);
  must(eq(rhs, F(D, 4n * A * A)), "−c/a + (b/2a)² = Δ / 4a²");
  if (isZero(half)) {
    square.steps.push(`b = 0, so there is nothing to complete: x² is already a perfect square. (Check: Δ / 4a² = ${S(D)} / ${4n * A * A} = ${T(rhs)}.)`);
  } else {
    square.steps.push(`Add (half of ${T(p)})² = (${T(half)})² = ${T(halfSquared)} to both sides: the right side becomes ${T(neg(q))} + ${T(halfSquared)} = ${T(rhs)}.`);
    square.steps.push(`The left side is now a perfect square: (${xPlus(half)})² = ${T(rhs)}.  (Check: Δ / 4a² = ${S(D)} / ${4n * A * A} = ${T(rhs)}.)`);
  }
  if (D === 0n) {
    square.steps.push(`The right side is 0, so ${xPlus(half)} = 0 and x = ${T(neg(half))}.`);
  } else {
    // sqrt(rhs) = sqrt(D) / (2|A|) = k·√m / (2|A|)
    const root = frac(k, 2n * abs(A));
    const rootText = (() => {
      const unit = D < 0n ? "i" : "";
      if (m === 1n && !unit) return T(root);
      const coef = root.den === 1n ? (root.num === 1n ? "" : String(root.num)) : `(${root.num}/${root.den})`;
      return `${coef}${unit}${m === 1n ? "" : `√${m}`}`;
    })();
    square.steps.push(
      `Take square roots of both sides: ${isZero(half) ? "x" : xPlus(half)} = ±√(${T(rhs)}) = ±${rootText}${D < 0n ? "  (the number under the root is negative, so i = √−1 appears)" : ""}.`,
    );
    square.steps.push(`Solve for x: x = ${T(neg(half))} ± ${rootText}, which is ${exact.text}.`);
  }

  // ---------------------------------------------------------------- formula
  const formula = { id: "formula", title: "Quadratic formula", available: true, note: "", steps: [] };
  formula.steps.push("x = (−b ± √(b² − 4ac)) / 2a");
  formula.steps.push(`Substitute a = ${S(A)}, b = ${S(B)}, c = ${S(C)}: x = (−${paren(B)} ± √(${paren(B)}² − 4·${paren(A)}·${paren(C)})) / (2·${paren(A)}).`);
  formula.steps.push(`Discriminant: Δ = ${B * B} − (${S(4n * A * C)}) = ${S(D)}. It is ${sign}${D === 0n ? ", so there is one repeated root" : D > 0n ? ", so there are two real roots" : ", so the roots are complex"}.`);
  if (D !== 0n) {
    const unit = D < 0n ? "i" : "";
    const root = radicalText(k, m, unit);
    const start = D < 0n ? `√(${S(D)}) = i·√${abs(D)}` : `√${S(D)}`;
    if (root !== `√${S(D)}`) formula.steps.push(`Simplify the root: ${start} = ${root}.`);
  }
  formula.steps.push(`So x = ${exact.text}.`);

  // ---------------------------------------------------------------- exact check by substitution
  const x0 = exact.re;
  const y0 = exact.im ? frac(exact.im.coef, exact.im.den) : F(0);
  const complex = exact.kind === "complex";
  const M = complex ? -exact.im.radicand : exact.im ? exact.im.radicand : 1n;
  const sLabel = complex ? (exact.im.radicand === 1n ? "i" : `i√${exact.im.radicand}`) : exact.im && exact.im.radicand !== 1n ? `√${exact.im.radicand}` : "";
  const lines = [];
  let verified = true;
  const signs = exact.im ? [-1n, 1n] : [1n];
  const names = exact.im ? ["x₁", "x₂"] : ["x"];
  signs.forEach((sg, i) => {
    const y = mul(y0, F(sg));
    const { rat: ratPart, irr } = substituteExact(A, B, C, x0, y, M);
    const ok = isZero(ratPart) && isZero(irr);
    verified = verified && ok;
    const root = exact.roots[exact.im ? i : 0];
    lines.push(
      `${names[i]} = ${root}: a·x² + b·x + c = ${polyAt(A, B, C, root)} → ${M === 1n ? T(ratPart) : `rational part ${T(ratPart)}, ${sLabel} part ${T(irr)}`}  ${ok ? "✓" : "✗ NOT 0"}`,
    );
  });
  must(verified, "both exact roots satisfy ax² + bx + c = 0");

  return {
    coefficients: { A, B, C },
    discriminant: D,
    hint,
    intro,
    methods: [factoring, square, formula],
    check: {
      intro: "Substitute each exact root back into a·x² + b·x + c. The arithmetic is exact (fractions and square roots are kept symbolic), so a result of 0 is a proof for these roots, not a rounding.",
      lines,
      verified,
    },
    facts: { exact, half, rhs, factoring: factorFacts, signs: sign },
  };
}

function polyAt(A, B, C, root) {
  const r = /^−|[ /√]/.test(root) ? `(${root})` : root;
  return `${paren(A)}·${r}² + ${paren(B)}·${r} + ${paren(C)}`;
}
