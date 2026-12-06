# Quadratic Solver

Solve **ax² + bx + c = 0** and see what the numbers mean. You get roots that stay accurate at extreme coefficients,
the vertex, the axis and the three standard forms, plus a parabola you can reshape by dragging.

**Live:** https://shashankedu02.github.io/quadratic-solver/

[![CI](https://github.com/shashankedu02/quadratic-solver/actions/workflows/ci.yml/badge.svg)](https://github.com/shashankedu02/quadratic-solver/actions/workflows/ci.yml)

<img src="docs/screenshot-dark.png" alt="Quadratic Solver showing x² − 5x + 6 = 0 with roots 2 and 3, the vertex, the forms and an interactive graph" width="760">

Exact roots shown under the decimals (real screenshot of the running page):

<img src="docs/screenshot-exact.png" alt="x² − 5x + 3 = 0 with decimal roots 0.697224 and 4.30278 and the exact form (5 ± √13) / 2" width="760">

## Features

- **Numerically stable roots.** The textbook formula (−b ± √Δ) / 2a subtracts two nearly equal numbers when b² ≫ 4ac.
  This app uses q = −(b + sign(b)·√Δ)/2, x₁ = q/a, x₂ = c/q instead.
  - Measured comparison against the textbook formula, with the numbers reproduced by a test: [docs/PRECISION.md](docs/PRECISION.md).
  - Try the *Precision test* preset (a = 1, b = 10⁸, c = 1): both roots, −10⁸ and −10⁻⁸, come out accurate.
- **Real, repeated and complex roots**, with the discriminant explained.
- **Exact answers.** When the coefficients are exact decimals (up to 9 decimal places, 15 digits), roots are also shown exactly, with
  simplified radicals: `(5 ± √13) / 2`, `−2 and 1/2`, `−1 ± 2i`. The arithmetic uses BigInt, so nothing is rounded.
  Inputs that are not exact decimals (for example dragged graph values such as 0.30000000000000004) show decimals only.
- **Learn panel (teaching mode).** For exact-decimal inputs, worked solutions by factoring, completing the square and the quadratic formula,
  a note on which method fits (from the discriminant), and an exact substitution check of each root. Each step is asserted against the one
  before while the lesson is built, so a lesson that displays has consistent steps. Factoring is shown only when Δ is a perfect square.
  ![Learn panel for x² − 5x + 3 = 0](docs/screenshot-teaching.png)
- **Vertex, axis of symmetry, y-intercept, and min/max.**
- **Standard, vertex and factored forms**, plus a step-by-step working panel with a Vieta check.
- **An interactive graph:**
  - drag the vertex to move the curve, and the handle to stretch it;
  - grid labels adapt to any scale, and the view fits itself to the roots and vertex;
  - hover to read (x, y), and zoom or fit with the toolbar.
- **Keyboard support.**
  - On the graph: arrows move the vertex, <kbd>Shift</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd> stretch it, <kbd>F</kbd> refits.
  - In the inputs: <kbd>↑</kbd>/<kbd>↓</kbd> step the value (<kbd>Shift</kbd> for ×10).
- **Shareable links:** the coefficients live in the URL (`?a=1&b=-5&c=6`).
- **Dark and light themes** that follow your system setting. No external fonts, scripts or trackers.
- **Works offline** after one visit and can be installed (manifest + service worker). Text and graph colours are tested against WCAG contrast limits in both themes; see [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) for what was and was not checked.

## Run locally

It is a static site, so any local web server works (ES modules don't load from `file://`):

```bash
python -m http.server 8000
# open http://localhost:8000
```

## Tests

The maths lives in `src/quadratic.js`, separate from the interface, and is tested with Node's built-in test runner.
No dependencies are needed.

```bash
node --test tests/*.test.js     # includes property tests against 60-digit exact arithmetic, edge cases and size/speed budgets
node scripts/contrast.js        # prints the contrast table
node --test tests/browser/offline.test.mjs   # needs Playwright and Chrome
BROWSER=firefox node --test tests/browser/ui.test.mjs   # chromium (default), firefox or webkit; see docs/TESTING.md
```

The tests cover:
- each root type, and the large-b precision case (checked by relative residual);
- rounding near Δ = 0;
- rejection of a = 0 and non-finite input;
- vertex round trips;
- the graph fit containing every point of interest;
- number and polynomial formatting;
- exact roots (`tests/exact.test.js`): rational, irrational, complex and repeated cases; simplified radicals; decimals scaled not
  rounded; inputs refused when not exact; and two generated checks: 3000 random equations where the exact roots agree with the numeric
  solver to 1e-9 relative, and 1500 where the exact Vieta identities (sum = −b/a, product = c/a) hold in exact arithmetic.
- colour contrast (`tests/contrast.test.js`): every text colour at least 4.5:1 and every graph colour at least 3:1, in both themes;
- teaching mode (`tests/teach.test.js`): a lesson is built for every equation in a grid of about 2,900 (integer and decimal coefficients) and
  the exact check verifies each one; factors expand back to the original coefficients; the completing-the-square right side equals
  Δ/4a²; the hint follows Δ; and a negative control shows the exact check rejects wrong roots.

## Structure

```
index.html          markup and accessibility labels
styles.css          dark/light design tokens and layout
src/quadratic.js    pure maths: solve, describe, forms, view fitting (no DOM)
scripts/precision.js reproduces the numbers in docs/PRECISION.md
src/exact.js        exact roots with BigInt: fractions, simplified radicals, exact complex form (no DOM)
src/teach.js        worked solutions with self-checked steps and an exact substitution check (no DOM)
sw.js, manifest.webmanifest, icons/   offline cache and install metadata
scripts/contrast.js WCAG contrast table from the CSS tokens
src/app.js          interface: inputs, results, canvas graph, dragging, URL state
tests/              node:test suites for src/quadratic.js, src/exact.js and src/teach.js
```

## Limitations

- Exact form: a square factor of the discriminant is pulled out by trial division up to 20 000. If a larger prime square is hiding in
  Δ the radical is still correct but not fully simplified, and the working panel says so. The exact line was checked in headless Chrome
  (`?a=1&b=-5&c=3` and three other equations); it was not tested on a phone or with a screen reader.
- Learn panel: checked in headless Chrome on one equation (`?a=1&b=-5&c=3`) for rendering and console errors; not tested on a phone or with a
  screen reader. Steps are checked by the code and the tests, but the wording of the explanations has not been reviewed by a teacher.
  It shows nothing for coefficients that are not exact decimals.
- Real coefficients only. Coefficients beyond about 10¹⁵⁴ overflow b² in double precision.
- Dragging the stretch handle keeps |a| ≥ 0.001 (at a = 0 the curve is a straight line), and the app says so while
  it is holding the value.

## License

[MIT](LICENSE)
