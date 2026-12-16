/** Addresses that open the validation page with an empty field instead of looking up a code. */
const LOOKUP_PAGES = new Set(["CONSULTA", "INDEX", "BUSCAR"]);

/**
 * Reads a certificate code from what people actually paste: the code itself, in any case and with
 * stray spaces, or the whole verification link. Returns "" when there is nothing to look up.
 * Older certificates use other formats, so the shape of the code is not checked here.
 */
export function parseCertificateCode(input: string): string {
  let text = input.trim();
  const link = /\/certificados\/validar\/([^/?#\s]*)/i.exec(text);
  if (link) text = link[1];
  try {
    text = decodeURIComponent(text);
  } catch {
    // A lone "%" is not an encoded link; use it as typed.
  }
  // Word processors and PDFs swap the hyphen for longer dashes.
  const code = text
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/\s+/g, "")
    .toUpperCase();
  return LOOKUP_PAGES.has(code) ? "" : code;
}
