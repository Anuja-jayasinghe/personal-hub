/** Number fields accept only numbers (C260): true when `text` has nothing a plain amount could not hold. */
export function numberTextAllowed(text: string, negative: boolean): boolean {
  return (negative ? /^[0-9.\-]*$/ : /^[0-9.]*$/).test(text);
}
