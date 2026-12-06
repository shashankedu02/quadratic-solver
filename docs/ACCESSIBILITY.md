# Accessibility and offline use

What was checked, how to repeat it, and what was not checked.

## Colour contrast (measured)

`node scripts/contrast.js` reads the colour tokens from `styles.css` and prints WCAG 2.x contrast ratios on the page background and on a
panel (the translucent panel tint laid over the page), for both themes. `tests/contrast.test.js` fails if any text colour drops under
4.5:1 or any graph/accent colour under 3:1.

The first run found real failures, which were fixed in `styles.css`:

| Token | Before (worst of page/panel) | After |
|---|---|---|
| dark `--faint` (hints, eyebrow, footer) | 3.81 | 5.36 |
| light `--faint` | 2.92 | 4.91 |
| light `--accent-2` (links) | 3.41 | 4.96 |
| light `--root` (root values) | 3.49 | 5.08 |
| light `--shape` (notice text) | 2.95 | 4.65 |
| light `--vertex` | 4.26 | 5.59 |
| light `--danger` (error text) | 4.35 | 5.82 |
| light `--label` | 4.43 | 5.29 |

After the change every text colour is at least 4.5:1 and every graph colour at least 3:1 in both themes.

Limits of this check: it covers the named tokens against the page and panel backgrounds. It does not check colours inside the canvas graph
against each other, text over the background glow ("aura"), disabled states, or colour-blind separation of root and vertex marks (they are
also distinguished by label, not colour alone, but that was not tested with a simulator).

## Keyboard and screen reader (reviewed in the markup, not tested with a screen reader)

Present in `index.html` / `styles.css`: `lang="en"`, a `<label>` for each coefficient, `aria-label` on the stepper and zoom buttons, a
`role="alert"` input error, `role="status"` notice, `aria-live` on the equation and results, a visible `:focus-visible` outline, and a
focusable graph canvas.

Not verified: how NVDA, VoiceOver or TalkBack read the results, whether the live regions are too chatty while dragging, and whether
every graph interaction has a keyboard equivalent. The canvas has a single text label, so its shape is not described to a screen reader;
the numbers are in the results beside it.

## Offline

`manifest.webmanifest` and `sw.js` make the page installable and cache all of its files on first visit (cache-first). `tests/browser/offline.test.mjs`
runs in real Chrome: after one visit it switches the network off, reloads, and checks that an equation still solves (`√13` for
`x² − 5x + 3`). CI runs it.

Not checked: installing on a phone, Safari/Firefox service-worker behaviour, and the update flow (bump `VERSION` in `sw.js` when a listed
file changes, or users keep the old copy until the cache name changes). The icons are simple generated placeholders, not designed artwork.
