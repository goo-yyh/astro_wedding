export const weddingYears = [2027, 2028, 2029] as const;

export function weddingYearPath(year: number) {
  return `/wedding-dates/${year}/`;
}
