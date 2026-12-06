// Reproduces every number in docs/PRECISION.md:  node scripts/precision.js
import { solve } from "../src/quadratic.js";
import { exactRoots } from "../src/exact.js";

/** The textbook formula, kept here only to show what goes wrong. */
export function naive(a, b, c) {
  const root = Math.sqrt(b * b - 4 * a * c);
  return [(-b - root) / (2 * a), (-b + root) / (2 * a)];
}

/** Relative error of a computed value against a reference. */
export const relError = (value, reference) => Math.abs(value - reference) / Math.abs(reference);

/** The small root of x² + bx + 1 for large b is, to double precision, 1/b·(1 + 1/b² + ...) — computed here from a series, not from the solver. */
export function smallRootReference(b) {
  const t = 1 / (b * b);
  return -(1 / b) * (1 + t + 2 * t * t + 5 * t ** 3);
}

export function table(bs = [1e4, 1e6, 1e8, 1e10]) {
  return bs.map((b) => {
    const reference = smallRootReference(b);
    const [n1, n2] = naive(1, b, 1); // n2 is the small root
    const stable = solve(1, b, 1).roots[1]; // sorted ascending: roots[1] is the small one
    return { b, reference, naive: n2, stable, naiveRelError: relError(n2, reference), stableRelError: relError(stable, reference) };
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const row of table()) {
    console.log(`b=${row.b}  reference=${row.reference.toExponential(15)}  naive=${row.naive.toExponential(6)} (rel err ${row.naiveRelError.toExponential(2)})  stable=${row.stable.toExponential(15)} (rel err ${row.stableRelError.toExponential(2)})`);
  }
  console.log("exact form for x² + 10x + 1:", exactRoots(1, 10, 1).text);
}
