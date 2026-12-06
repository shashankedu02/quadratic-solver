# Why the textbook quadratic formula loses digits, and what this app does instead

For x² + bx + 1 = 0 with large b, one root is large (≈ −b) and one is tiny (≈ −1/b). The textbook formula computes the tiny
root as (−b + √(b² − 4)) / 2: two numbers almost equal to b, subtracted. Their leading digits cancel and what is left is rounding
error. This app computes q = −(b + sign(b)·√Δ) / 2 (no subtraction of nearly equal numbers) and then x₁ = q / a, x₂ = c / q.

## Measured, in IEEE-754 double precision

Small root of x² + bx + 1. Reference: the series −(1/b)(1 + 1/b² + 2/b⁴ + 5/b⁶), which does not use either formula.
Reproduce with `node scripts/precision.js`; the numbers below are asserted in `tests/precision.test.js`.

| b | textbook formula | relative error | this app | relative error |
|---|---|---|---|---|
| 10⁴ | −1.000000e-4 | about 1.1 × 10⁻⁹ | −1.000000010000000e-4 | below 10⁻¹⁵ |
| 10⁶ | −1.000008e-6 | about 7.6 × 10⁻⁶ | −1.000000000001000e-6 | below 10⁻¹⁵ |
| 10⁸ | −7.450581e-9 | about 0.26 | −1.000000000000000e-8 | below 10⁻¹⁵ |
| 10¹⁰ | 0 | 1 (the root is lost) | −1.000000000000000e-10 | below 10⁻¹⁵ |

At b = 10⁸ the textbook answer is wrong in its first digit; at b = 10¹⁰ it reports zero. The stable form stays within a few units
in the last place for every b tested (10⁴, 10⁶, 10⁸, 10¹⁰, 10¹²; the four-term reference series is not accurate enough below 10⁴ to judge).

## What this does not show
- Only one family of equations (a = c = 1, large positive b). Other cancellations (for example b² ≈ 4ac, which is a
  different problem: the discriminant itself loses digits) are handled by a relative tolerance, not by this method.
- Double precision only. For exactly-representable decimal inputs the app also shows exact roots (`src/exact.js`), which have no
  rounding at all.
