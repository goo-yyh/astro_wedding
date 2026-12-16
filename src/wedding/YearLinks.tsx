import { weddingYears, weddingYearPath } from "./years";

export function YearLinks({
  current,
  newTab,
}: {
  current?: number;
  newTab?: boolean;
}) {
  return (
    <nav class="year-links" aria-label="周末宜嫁娶日期表年份">
      {weddingYears.map((year) => (
        <a
          key={year}
          href={weddingYearPath(year)}
          aria-current={year === current ? "page" : undefined}
          aria-label={`${year} 年周末宜嫁娶日期表`}
          target={newTab ? "_blank" : undefined}
          rel={newTab ? "noopener" : undefined}
        >
          {year} 年
        </a>
      ))}
    </nav>
  );
}
