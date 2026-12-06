# Testing

Everything below runs in CI on every push (`.github/workflows/ci.yml`). Seeds are fixed, so any failure reproduces.

## What is checked, and against what

| Test file | What it checks | Against |
|---|---|---|
| `property.test.js` | 14,710 random real-root cases and 2,661 complex cases (coefficients up to 9 digits, mixed signs and magnitudes) | 60-digit BigInt roots (`isqrt` of the exact discriminant). Worst relative error seen: 4.4e-16. Also: Vieta product, `repeated` only inside the documented 1e-12 tolerance, and invariance under scaling by powers of two |
| `exact_property.test.js` | 20,000 random exact decimals: exact roots (BigInt, simplified radicals) agree with the float solver; exact coefficients have gcd 1; `teach()` never throws on 5,000 random inputs | The float solver and plain integer arithmetic |
| `edge.test.js` | Huge and tiny coefficients, invalid values, hostile input strings, linear-time parsing, non-finite graph windows | Fixed expectations written from the maths |
| `budget.test.js` | Shipped size (under 120 KB raw, 40 KB gzipped, no dependencies), no network requests, speed | Fixed budgets |
| `teach.test.js`, `exact.test.js`, `quadratic.test.js`, `precision.test.js`, `contrast.test.js` | Teaching steps, exact forms, the stable formula vs the textbook formula, WCAG contrast | Hand-checked cases and measured numbers |
| `browser/ui.test.mjs` | Typing, bad input, hostile links, keyboard, 320 px layout, labelled controls | A real browser: Chromium, Firefox and WebKit in CI |
| `browser/offline.test.mjs` | Loads and solves with the network off after one visit | Chromium |

## Bugs these tests found (kept as regression tests)

1. **Overflow gave wrong roots.** For `a = 1, b = 1e200, c = 1`, `b*b` overflowed to Infinity and the solver reported a *repeated* root at −5e199 instead of −1e200 and −1e−200. Also `1e200, 1e200, 1e200` produced NaN. Fixed by scaling all three coefficients by a power of two first (exact in binary, roots unchanged).
2. **A link could freeze the page.** `?a=1&b=1e200&c=1` made the graph grid loop run forever once the view window became non-finite. Found by the browser test timing out. Fixed: the grid is computed by index and bounded (`gridValues`), and `fitView` always returns a finite window.
3. **`gridValues` itself** first looped past 2^53 (a second hang), caught by its own unit test, now guarded.

## Not checked

- Real phones and screen readers: only a layout and labelling test in three engines. A screen-reader pass (NVDA/VoiceOver) has not been done.
- Colour contrast is tested for text and graph colours in both themes, not for every state (hover, focus on every control).
- Results for inputs whose true root is outside the float range (for example `a = 5e-324`) are reported as ±Infinity and shown as "—"; the discriminant is shown as "—" when it overflows, and as 0 when it underflows.
- Speed budgets are generous guards (measured here: 200,000 solves in about 86 ms and 2,000 lessons in about 105 ms on 2 CPUs; shipped size 69 KB raw, 21.6 KB gzipped), not benchmarks.
