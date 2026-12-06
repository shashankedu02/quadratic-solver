// Exact roots of ax² + bx + c = 0 for coefficients that are exact decimals, using BigInt so nothing is rounded.
// Pure functions, no DOM. Returns null whenever the input cannot be treated exactly, and the caller falls back to decimals.

/** Largest number of decimal places and total digits accepted as "exact". 0.1 + 0.2 (= 0.30000000000000004) is not. */
export const MAX_DECIMALS = 9;
export const MAX_DIGITS = 15;
/** Trial-division limit when pulling square factors out of the discriminant. */
const FACTOR_LIMIT = 20000n;

export const abs = (n) => (n < 0n ? -n : n);
export const gcd = (x, y) => {
  x = abs(x);
  y = abs(y);
  while (y) [x, y] = [y, x % y];
  return x;
};

function isqrt(n) {
  if (n < 2n) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  while (x * x > n) x -= 1n;
  while ((x + 1n) * (x + 1n) <= n) x += 1n;
  // Number(n) loses precision above 2^53, so refine with Newton steps.
  for (;;) {
    const next = (x + n / x) >> 1n;
    if (abs(next - x) <= 1n) {
      x = next;
      break;
    }
    x = next;
  }
  while (x * x > n) x -= 1n;
  while ((x + 1n) * (x + 1n) <= n) x += 1n;
  return x;
}

/** "12.50" → { int: 125n, scale: 1 } meaning 12.5 = 125 / 10¹. null if not an exact short decimal. */
function toScaled(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const text = String(value);
  if (/e/i.test(text)) return null;
  const negative = text.startsWith("-");
  const [whole, fraction = ""] = text.replace("-", "").split(".");
  if (fraction.length > MAX_DECIMALS || whole.length + fraction.length > MAX_DIGITS) return null;
  const int = BigInt(whole + fraction);
  return { int: negative ? -int : int, scale: fraction.length };
}

/** Pull square factors out of n > 0: n = k² · m. `squarefree` is false when m could not be proven square-free. */
export function simplifyRadical(n) {
  let k = 1n;
  let m = n;
  for (let p = 2n; p <= FACTOR_LIMIT && p * p <= m; p += p === 2n ? 1n : 2n) {
    const pp = p * p;
    while (m % pp === 0n) {
      m /= pp;
      k *= p;
    }
  }
  const root = isqrt(m);
  if (root * root === m) return { k: k * root, m: 1n, squarefree: true };
  const squarefree = FACTOR_LIMIT * FACTOR_LIMIT >= m;
  return { k, m, squarefree };
}

export const signed = (n) => `${n < 0n ? "−" : ""}${abs(n)}`;

export const frac = (num, den) => {
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den) || 1n;
  return { num: num / g, den: den / g };
};
export const fracText = ({ num, den }) => {
  const sign = num < 0n ? "−" : "";
  return den === 1n ? `${sign}${abs(num)}` : `${sign}${abs(num)}/${den}`;
};

/**
 * The coefficients as whole numbers with no common factor (decimals multiplied up, then divided by their gcd), or null when
 * the input is not an exact short decimal or a is 0. The equation Ax² + Bx + C = 0 has the same roots as ax² + bx + c = 0.
 * `scaled` says whether anything changed, so a lesson can say "multiply through by ..." only when it is true.
 */
export function exactCoefficients(a, b, c) {
  const sa = toScaled(a);
  const sb = toScaled(b);
  const sc = toScaled(c);
  if (!sa || !sb || !sc || sa.int === 0n) return null;
  const scale = Math.max(sa.scale, sb.scale, sc.scale);
  const up = (s) => s.int * 10n ** BigInt(scale - s.scale);
  let A = up(sa);
  let B = up(sb);
  let C = up(sc);
  const multiplier = 10n ** BigInt(scale);
  const g = gcd(gcd(A, B), C);
  A /= g;
  B /= g;
  C /= g;
  return { A, B, C, multiplier, divisor: g };
}

/**
 * Exact roots, or null. The result describes both roots as  (−b ± coef·√radicand) / denom  (or with i for complex):
 *   { kind, text, roots: [text, text], re: {num, den}, im: {coef, radicand, den} | null, discriminant, squarefree }
 * `re` is the exact real part (the midpoint of the two roots); `im` is the exact ± part, coef·√radicand / den, and is null only for a repeated root.
 * For two distinct rational roots `im.radicand` is 1.
 */
export function exactRoots(a, b, c) {
  const coefficients = exactCoefficients(a, b, c);
  if (!coefficients) return null;
  const { A, B, C } = coefficients;

  const D = B * B - 4n * A * C;
  const twoA = 2n * A;
  const re = frac(-B, twoA);

  if (D === 0n) {
    const text = fracText(re);
    return { kind: "repeated", text, roots: [text, text], re, im: null, discriminant: D, squarefree: true };
  }

  const { k, m, squarefree } = simplifyRadical(abs(D));
  const complex = D < 0n;

  if (m === 1n && !complex) {
    const r1 = frac(-B - k, twoA);
    const r2 = frac(-B + k, twoA);
    const ordered = r1.num * r2.den <= r2.num * r1.den ? [r1, r2] : [r2, r1];
    const roots = ordered.map(fracText);
    return { kind: "real", text: `${roots[0]} and ${roots[1]}`, roots, re, im: { coef: k, radicand: 1n, den: abs(twoA) }, discriminant: D, squarefree: true };
  }

  // Irrational real roots, or complex roots: (−B ± k√m) / 2A with the common factor removed.
  const rad = m === 1n ? "" : `√${m}`;
  const unit = complex ? "i" : "";
  const g2 = gcd(gcd(B, k), twoA) || 1n;
  const pn = -B / g2;
  const kn = k / g2;
  let dn = twoA / g2;
  let pnum = pn;
  if (dn < 0n) {
    dn = -dn;
    pnum = -pnum;
  }
  const kPart = `${kn === 1n && (rad || unit) ? "" : kn}${unit}${rad}`;
  const imText = complex && m === 1n && kn === 1n ? "i" : kPart;
  const single = (sign) => {
    const left = pnum === 0n ? "" : signed(pnum);
    const op = sign === "+" ? (pnum === 0n ? "" : " + ") : pnum === 0n ? "−" : " − ";
    return `${left}${op}${imText}`;
  };
  let text;
  let roots;
  if (dn === 1n) {
    text = pnum === 0n ? `±${imText}` : `${signed(pnum)} ± ${imText}`;
    roots = [single("-"), single("+")];
  } else {
    const num = `${signed(pnum)} ± ${imText}`;
    text = pnum === 0n ? `${imText === "i" ? "±i" : `±${imText}`}/${dn}` : `(${num}) / ${dn}`;
    roots = [`(${single("-")}) / ${dn}`, `(${single("+")}) / ${dn}`];
    if (pnum === 0n) roots = [`−${imText}/${dn}`, `${imText}/${dn}`];
  }
  const imPart = { coef: kn, radicand: m, den: dn };
  return { kind: complex ? "complex" : "real-irrational", text, roots, re, im: imPart, discriminant: D, squarefree };
}

/** Numeric value of an exact result's roots, for comparing with the floating-point solver (tests and sanity checks). */
export function exactToNumbers(exact) {
  const re = Number(exact.re.num) / Number(exact.re.den);
  if (!exact.im) return { re: [re, re], im: [0, 0] };
  const part = (Number(exact.im.coef) * Math.sqrt(Number(exact.im.radicand))) / Number(exact.im.den);
  return exact.kind === "complex" ? { re: [re, re], im: [-part, part] } : { re: [re - part, re + part], im: [0, 0] };
}
