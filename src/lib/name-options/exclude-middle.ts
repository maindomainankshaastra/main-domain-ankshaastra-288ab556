/**
 * Per-option "middle name is Father's / Husband's name" handling.
 *
 * Each name option (Option 1 / Option 2) is asked separately in the admin form:
 *   - ticked   -> the middle word(s) of THAT option are NOT counted in the numbers
 *   - unticked -> the option is calculated exactly as typed
 *   - null / undefined (old reports saved before this feature) -> `legacy` fallback
 *
 * Only the calculation changes. What the report SHOWS stays exactly as typed.
 */

/** Spelling variants of one option: "Viivvaann / Veiivvaan Vinay Panddey". */
const DEFAULT_SPLIT = /[\/|;,]/;

/**
 * Reduce a typed option to the single full name the numbers are calculated on,
 * using the same rule both generators already use:
 *   "Reyyansh / Reyanshh Khaitan" -> "Reyyansh Khaitan"   (spellings share the surname)
 *   "Aarav Kumar / Aaruv Kumar"   -> "Aarav Kumar"        (complete alternative names)
 */
export function primaryOptionName(typed: string, splitter: RegExp = DEFAULT_SPLIT): string {
  const variants = typed.split(splitter).map((s) => s.trim().replace(/\s+/g, " ")).filter(Boolean);
  if (variants.length <= 1) return variants[0] ?? typed.trim().replace(/\s+/g, " ");
  if (variants[0].split(" ").length >= 2) return variants[0];
  const tail = variants[variants.length - 1].split(" ").slice(1).join(" ");
  return `${variants[0]} ${tail}`.trim();
}

/**
 * Drop every word between the first name (first word) and the last name (last word).
 * "Veiivvaan Vinay Panddey"          -> "Veiivvaan Panddey"
 * "Veiivvaan Vinay Mukesh Panddey"   -> "Veiivvaan Panddey"
 * "Veiivvaan Panddey" (no middle)    -> unchanged
 */
export function removeMiddleWords(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) return words.join(" ");
  return `${words[0]} ${words[words.length - 1]}`;
}

/**
 * The string the numbers should be calculated on for one option.
 * `middleIsFather`: the option's own tick. `legacy` runs only when the tick was never saved (null/undefined).
 */
export function optionNameForNumerology(
  typed: string,
  middleIsFather: boolean | null | undefined,
  legacy: (typed: string) => string,
  splitter: RegExp = DEFAULT_SPLIT,
): string {
  if (middleIsFather === true) return removeMiddleWords(primaryOptionName(typed, splitter));
  if (middleIsFather === false) return typed;
  return legacy(typed);
}
