// The cheque that has just gone into the bank, so the wall can show it arriving.
let landed: string | null = null;
export const setLanded = (id: string) => {
  landed = id;
};
export const takeLanded = (id: string): boolean => {
  if (landed !== id) return false;
  landed = null;
  return true;
};
export const hasLanded = () => landed !== null;
