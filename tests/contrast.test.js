import assert from "node:assert/strict";
import { test } from "node:test";

import { GRAPHIC_TOKENS, TEXT_TOKENS, over, parse, ratio, surfaces, table, THEMES } from "../scripts/contrast.js";

test("the ratio function matches known WCAG values", () => {
  const white = { r: 255, g: 255, b: 255, a: 1 };
  const black = { r: 0, g: 0, b: 0, a: 1 };
  assert.ok(Math.abs(ratio(white, black) - 21) < 1e-9);
  assert.ok(Math.abs(ratio(white, white) - 1) < 1e-9);
  assert.ok(Math.abs(ratio(parse("#767676"), white) - 4.54) < 0.01); // the well-known smallest grey that passes AA on white
});

test("tokens are read from styles.css for both themes", () => {
  for (const theme of ["dark", "light"]) for (const name of [...TEXT_TOKENS, ...GRAPHIC_TOKENS, "bg", "panel"]) assert.ok(THEMES[theme][name], `${theme} ${name}`);
});

test("every text colour reaches 4.5:1 (WCAG AA) on the page and on a panel, in both themes", () => {
  const textUses = [...TEXT_TOKENS, "accent-2", "vertex", "shape", "danger", "root"]; // all of these are used as text colours in styles.css
  for (const theme of ["dark", "light"]) {
    const { page, panel } = surfaces(theme);
    for (const name of textUses) {
      const fg = parse(THEMES[theme][name]);
      assert.ok(ratio(over(fg, page), page) >= 4.5, `${theme} ${name} on page`);
      assert.ok(ratio(over(fg, panel), panel) >= 4.5, `${theme} ${name} on panel`);
    }
  }
});

test("graph and accent colours reach 3:1 (WCAG non-text contrast)", () => {
  for (const row of table()) if (GRAPHIC_TOKENS.includes(row.token)) assert.ok(row.onPage >= 3 && row.onPanel >= 3, `${row.theme} ${row.token}`);
});
