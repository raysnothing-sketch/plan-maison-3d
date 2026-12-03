/**
 * Formatage numérique déterministe (identique côté serveur et client).
 *
 * `toLocaleString("fr-FR")` produit un séparateur de milliers dont le point de
 * code dépend de la version d'ICU : espace fine insécable (U+202F) dans le
 * navigateur, parfois espace insécable (U+00A0) dans Node.js. Ce décalage
 * provoque un mismatch d'hydratation React. On formate donc à la main avec un
 * séparateur fixe.
 */
export function fmtNumber(value: number, digits = 1): string {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  const fixed = rounded.toFixed(digits);
  const [int, dec] = fixed.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, "\u202F");
  return dec ? `${grouped},${dec}` : grouped;
}
