// WCAG 2.x contrast ratios for the colour tokens in styles.css, both themes. Reproduces docs/ACCESSIBILITY.md numbers.
// Tokens are read from the CSS file itself, so a changed colour changes the result.  Run: node scripts/contrast.js
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "styles.css"), "utf8");

function tokens(block) {
  const out = {};
  for (const [, name, value] of block.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) out[name] = value.trim();
  return out;
}

const darkBlock = css.slice(css.indexOf(":root"), css.indexOf("@media (prefers-color-scheme: light)"));
const lightStart = css.indexOf("@media (prefers-color-scheme: light)");
const lightBlock = css.slice(lightStart, css.indexOf("* { box-sizing", lightStart));
export const THEMES = { dark: tokens(darkBlock), light: { ...tokens(darkBlock), ...tokens(lightBlock) } };

export function parse(color) {
  const hex = color.match(/^#([0-9a-f]{6})$/i);
  if (hex) return { r: parseInt(hex[1].slice(0, 2), 16), g: parseInt(hex[1].slice(2, 4), 16), b: parseInt(hex[1].slice(4), 16), a: 1 };
  const rgba = color.match(/^rgba?\(([^)]+)\)$/);
  if (rgba) {
    const [r, g, b, a = 1] = rgba[1].split(",").map(Number);
    return { r, g, b, a };
  }
  throw new Error(`cannot parse colour: ${color}`);
}

export const over = (top, bottom) => ({
  r: top.r * top.a + bottom.r * (1 - top.a),
  g: top.g * top.a + bottom.g * (1 - top.a),
  b: top.b * top.a + bottom.b * (1 - top.a),
  a: 1,
});

const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const luminance = ({ r, g, b }) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** Colour a token shows as, on the page background, after the panel tint is laid over it. */
export function surfaces(theme) {
  const t = THEMES[theme];
  const page = over(parse(t.bg), { r: 0, g: 0, b: 0, a: 1 });
  const panel = over(parse(t.panel), page);
  return { page, panel };
}

export const TEXT_TOKENS = ["text", "muted", "faint", "label"];
export const GRAPHIC_TOKENS = ["accent", "accent-2", "root", "vertex", "shape", "danger"];

export function table() {
  const rows = [];
  for (const theme of Object.keys(THEMES)) {
    const t = THEMES[theme];
    const { page, panel } = surfaces(theme);
    for (const name of [...TEXT_TOKENS, ...GRAPHIC_TOKENS]) {
      const fg = parse(t[name]);
      rows.push({ theme, token: name, onPage: ratio(over(fg, page), page), onPanel: ratio(over(fg, panel), panel) });
    }
  }
  return rows;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log("theme  token     on page  on panel");
  for (const r of table()) console.log(`${r.theme.padEnd(6)} ${r.token.padEnd(9)} ${r.onPage.toFixed(2).padStart(7)}  ${r.onPanel.toFixed(2).padStart(8)}`);
}
