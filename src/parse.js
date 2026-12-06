/** Read a coefficient typed by a person (or taken from a shared link). Returns NaN for anything that is not a plain number. */
export function parse(text) {
  const cleaned = String(text).trim().replace(/−/g, "-").replace(/\s+/g, "");
  if (cleaned === "" || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(cleaned)) return Number.NaN;
  return Number(cleaned);
}
