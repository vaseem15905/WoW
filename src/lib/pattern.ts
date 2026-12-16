/** Dots are numbered 1-9, left to right and top to bottom. */
export const W_PATTERN = "1475963"; // down the left, up to the middle, down again, up the right

export const isPattern = (value: string) => /^[1-9]{4,9}$/.test(value) && new Set(value).size === value.length;

/** Adds a dot, picking up any unused dot the straight line passes over (as phone locks do). */
export function addDot(path: number[], dot: number): number[] {
  if (path.includes(dot)) return path;
  const last = path.at(-1);
  if (last === undefined) return [dot];
  const row = (n: number) => Math.floor((n - 1) / 3);
  const col = (n: number) => (n - 1) % 3;
  const between =
    (row(last) + row(dot)) % 2 === 0 && (col(last) + col(dot)) % 2 === 0 ? (last + dot) / 2 : undefined;
  return between && !path.includes(between) ? [...path, between, dot] : [...path, dot];
}
