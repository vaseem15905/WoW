const pad = (n: number) => String(n).padStart(2, "0");

/** Calendar day in the phone's own timezone, e.g. "2026-12-16". */
export const dayKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Value for a datetime-local input. */
export const toLocalInput = (date: Date) => `${dayKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;

export const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
export const addMonths = (date: Date, n: number) => new Date(date.getFullYear(), date.getMonth() + n, 1);

/** Days of a month, padded with nulls so that weeks start on Monday. */
export function monthCells(month: Date): (Date | null)[] {
  const year = month.getFullYear();
  const index = month.getMonth();
  const lead = (new Date(year, index, 1).getDay() + 6) % 7;
  const length = new Date(year, index + 1, 0).getDate();
  const cells: (Date | null)[] = Array(lead).fill(null);
  for (let day = 1; day <= length; day++) cells.push(new Date(year, index, day));
  while (cells.length % 7) cells.push(null);
  return cells;
}
