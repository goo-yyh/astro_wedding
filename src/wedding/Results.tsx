import type { ComponentChildren } from "preact";
import { evidence } from "./evidence";
import { useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  levels,
  recommendation,
  scoreLabel,
  type WeddingReport,
  verdict,
  solar,
  type Candidate,
  type Status,
  type Row,
} from "./calendar";
import { Choice, Check } from "./Controls";
import { Icon } from "./Icon";
const statuses: Status[] = ["可推荐", "待核对", "已排除"];
const color = (status: Status) =>
  ["good", "pending", "excluded"][statuses.indexOf(status)];
export function MonthGrid({
  month,
  days,
  pick,
}: {
  month: string;
  days: Map<string, Candidate>;
  pick: (d: Candidate) => void;
}) {
  const first = solar(month + "-01"),
    offset = (first.getWeek() + 6) % 7;
  const count = new Date(
    Date.UTC(first.getYear(), first.getMonth(), 0),
  ).getUTCDate();
  return (
    <div class="monthgrid">
      {Array.from("一二三四五六日", (x) => (
        <b>{x}</b>
      ))}
      {Array.from({ length: offset }, () => (
        <span />
      ))}
      {Array.from({ length: count }, (_, i) => {
        const date = first.next(i).toYmd(),
          day = days.get(date);
        return (
          <button
            type="button"
            disabled={!day}
            class={day ? color(day.status) : ""}
            aria-label={date + (day ? " " + day.status : "")}
            onClick={() => day && pick(day)}
          >
            {i + 1}
            {day && <i />}
          </button>
        );
      })}
    </div>
  );
}
function Compare({ a, b }: { a: Candidate; b: Candidate }) {
  const facts = a.rows
    .map((row, i) => [row, b.rows[i]] as const)
    .filter(([row]) => row.level !== "off");
  const pair = recommendation([a, b]);
  const different = facts.filter(([x, y]) => x.value !== y.value);
  const same = facts.filter(([x, y]) => x.value === y.value);
  const table = (rows: typeof facts) => (
    <table class="compare-table">
      <thead>
        <tr>
          <th scope="col">核对项</th>
          {[a, b].map((day) => (
            <th scope="col">
              {day.date}
              <small>周{"日一二三四五六"[day.week]}</small>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((pair) => (
          <tr>
            <th scope="row">
              {pair[0].label}
              <small>{levels[pair[0].level]}</small>
            </th>
            {pair.map((row) => (
              <td>
                <b class={row.value === 1 ? "good" : "pending"}>
                  {verdict(row)}
                </b>
                <small>{row.detail}</small>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <section class="comparison">
      <div class="pair-scores">
        {[a, b].map((day) => (
          <div class={day.date === pair.recommendedDate ? "preferred" : ""}>
            <strong>{day.date}</strong>
            <small>
              {day.score === null ? scoreLabel(day) : day.score + " 分"}
            </small>
          </div>
        ))}
      </div>
      <p>
        {pair.recommendedDate
          ? (pair.tiedDates.length > 1
              ? "两天同分，优先展示较早的 "
              : "更推荐 ") + dateText(pair.recommendedDate)
          : "这两天暂时都不能列为首选。"}
      </p>
      {different.length ? table(different) : <p>两天的规则匹配情况相同。</p>}
      {same.length > 0 && (
        <details>
          <summary>匹配情况相同的规则 · {same.length} 项</summary>
          {table(same)}
        </details>
      )}
    </section>
  );
}
function ScoreRing({ score }: { score: number | null }) {
  if (score === null) return null;
  return (
    <div
      class="score-ring"
      role="img"
      aria-label={"匹配分 " + score + " / 100"}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="46" />
        <circle
          cx="50"
          cy="50"
          r="46"
          pathLength="100"
          stroke-dasharray={score + " 100"}
        />
      </svg>
      <strong>{score}</strong>匹配分
    </div>
  );
}

function RuleDetails({ title, rows }: { title: string; rows: Row[] }) {
  if (!rows.length) return null;
  const matched = rows.filter((r) => r.value === 1);
  const attention = rows.filter((r) => r.value !== 1);
  const missing = attention.filter((r) => r.value === null).length;
  return (
    <details class="rule-details" open>
      <summary>
        <Icon name="chevron" size={18} />
        {title}
        <span>
          {matched.length} / {rows.length} 项符合
          {missing > 0 && " · " + missing + " 项待补"}
        </span>
      </summary>
      <ul>
        {[...attention, ...matched].map((r) => {
          const state =
            r.value === 1
              ? "pass"
              : r.value === null
                ? "missing"
                : r.level === "must"
                  ? "fail"
                  : "partial";
          return (
            <li class={"check-row " + state} key={r.id}>
              <span>{r.label}</span>
              <small>{r.detail}</small>
              <b>
                {state === "pass" && <Icon name="check" size={15} />}
                {verdict(r)}
              </b>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

function Checklist({ day, modify }: { day: Candidate; modify: () => void }) {
  const must = day.rows.filter((r) => r.level === "must");
  const prefs = day.rows.filter((r) => r.level === "prefer");
  const inactive = day.rows.filter((r) => r.level === "off");
  const facts = evidence(day);
  return (
    <div class="checklist">
      {day.score !== null ? (
        <div class="detail-score">
          <ScoreRing score={day.score} />
          {day.breakdown.length ? (
            <div class="breakdown" role="group" aria-label="各组偏好匹配率">
              {day.breakdown.map((g) => (
                <div key={g.group}>
                  <span>{g.group}</span>
                  <span class="rate-track" aria-hidden="true">
                    <span style={{ width: g.points + "%" }} />
                  </span>
                  <b>{Math.round(g.points)}%</b>
                  <small>{g.checked} 项</small>
                </div>
              ))}
            </div>
          ) : (
            <p>全部必须条件均符合，本次未启用偏好。</p>
          )}
        </div>
      ) : (
        <div class={"detail-message " + color(day.status)}>
          <strong>{scoreLabel(day)}</strong>
          <p>
            {day.status === "已排除"
              ? "未满足必须条件，" + facts.blocked.join("、") + "。"
              : day.status === "待核对"
                ? "必须条件缺少资料，暂时无法推荐这一天。"
                : prefs.length
                  ? "所选偏好都缺少资料，暂时无法计算匹配分。"
                  : "本次未启用筛选规则。"}
          </p>
        </div>
      )}
      {facts.missing.length > 0 && (
        <div class="missing-fields">
          <span>待补资料 · {facts.missing.join("、")}</span>
          <button type="button" class="text-button" onClick={modify}>
            去补充
            <Icon name="right" size={15} />
          </button>
        </div>
      )}
      <RuleDetails title="必须条件" rows={must} />
      <RuleDetails title="日期偏好" rows={prefs} />
      <div class="detail-extras">
        {day.score !== null && day.breakdown.length > 0 && (
          <details>
            <summary>
              <Icon name="chevron" size={16} />
              匹配分怎么算
            </summary>
            <p>
              必须条件用于筛选日期。偏好按组评分，符合计 1 分，部分符合计 0.5
              分，不符合计 0
              分，缺资料的项目暂不参与。各组匹配率取平均后四舍五入，得到总分。
            </p>
          </details>
        )}
        {inactive.length > 0 && (
          <details>
            <summary>
              <Icon name="chevron" size={16} />
              未启用规则 · {inactive.length} 项
            </summary>
            <p>{inactive.map((r) => r.label).join("、")}</p>
          </details>
        )}
        <details>
          <summary>
            <Icon name="chevron" size={16} />
            当日黄历
          </summary>
          <p class="almanac-line">
            <b class="good">宜</b>
            {day.yi.join("、")}
          </p>
          <p class="almanac-line">
            <b>忌</b>
            {day.ji.join("、")}
          </p>
          <small>历法来源 · lunar-typescript 1.8.6</small>
        </details>
      </div>
    </div>
  );
}
function describeConflict(days: Candidate[]) {
  const example = days[0]?.rows ?? [];
  const weekday = example.find(
    (row) => row.id === "week" && row.level === "must",
  );
  if (!weekday) return "";
  for (const rule of example.filter(
    (row) => row.level === "must" && row.group === 5 && row.id !== "week",
  )) {
    const available = days.filter((day) =>
      day.rows.some((row) => row.id === rule.id && row.value === 1),
    );
    if (
      available.length &&
      available.every((day) =>
        day.rows.some((row) => row.id === "week" && row.value === 0),
      )
    ) {
      const weekdays = [
        ...new Set(available.map((day) => "周" + "日一二三四五六"[day.week])),
      ].join("、");
      return (
        "「" +
        rule.label +
        "」在本次范围内可用的 " +
        available.length +
        " 天为" +
        weekdays +
        "，均不符合必须遵循的星期要求。"
      );
    }
  }
  return "";
}
function ResultDialog({
  title,
  day,
  close,
  children,
}: {
  title: string;
  day?: Candidate;
  close: () => void;
  children: ComponentChildren;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      class="result-dialog"
      aria-labelledby="dialog-title"
      {...{ closedby: "any" }}
      onClose={close}
    >
      <div class="title-row">
        <div>
          <h1 id="dialog-title">
            {title}
            {day && (
              <span class={"detail-status " + color(day.status)}>
                {day.status}
              </span>
            )}
          </h1>
          {day && (
            <small>
              星期{"日一二三四五六"[day.week]} · 农历{day.lunar}
            </small>
          )}
        </div>
        <form method="dialog">
          <button autofocus aria-label="关闭">
            <Icon name="close" />
          </button>
        </form>
      </div>
      {children}
    </dialog>
  );
}

function dateText(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return year + "年" + month + "月" + day + "日";
}

function DayNotes({
  facts,
  compact = false,
}: {
  facts: ReturnType<typeof evidence>;
  compact?: boolean;
}) {
  const notes = [
    ["排除原因", facts.blocked],
    ["待补", facts.missing],
    ["需留意", facts.tradeoffs],
  ] as const;
  return (
    <>
      {notes.map(([label, items], index) => {
        if (
          !items.length ||
          (compact &&
            index === 2 &&
            (facts.blocked.length || facts.missing.length))
        )
          return null;
        const count = 2;
        return (
          <p class={"day-note " + (index === 0 ? "blocked" : "")}>
            <b>{label}</b>
            {items.slice(0, count).join("、")}
            {items.length > count && "等 " + items.length + " 项"}
          </p>
        );
      })}
    </>
  );
}

function DateCard({
  day,
  featured,
  tied,
  open,
  chosen,
  toggle,
}: {
  day: Candidate;
  featured: boolean;
  tied: number;
  open: () => void;
  chosen: boolean;
  toggle?: (checked: boolean) => void;
}) {
  const facts = evidence(day);
  const subtitle = "周" + "日一二三四五六"[day.week] + " · 农历" + day.lunar;
  const title = dateText(day.date);
  return (
    <article
      class={"panel date-card " + (featured ? "best-date" : "alternative")}
      aria-label={(featured ? "首选婚期 " : day.status + " ") + title}
    >
      <header>
        <div class="card-date">
          {featured && <span class="best-label">首选婚期</span>}
          <h2>
            <time dateTime={day.date}>{title}</time>
          </h2>
          <span>{subtitle}</span>
        </div>
        {featured ? (
          <ScoreRing score={day.score} />
        ) : day.score !== null ? (
          <span class="card-score">
            <strong>{day.score}</strong> 分
          </span>
        ) : (
          <span class={"status-badge " + color(day.status)}>
            {day.status === "可推荐" ? "暂无评分" : day.status}
          </span>
        )}
      </header>
      <div class="card-evidence">
        {featured ? (
          <>
            <div class="reason-title">
              <h3>推荐依据</h3>
              {facts.must > 0 && (
                <span>
                  必须项 {facts.must}/{facts.must}
                </span>
              )}
              {facts.checked > 0 && (
                <span>
                  偏好 {facts.matched}/{facts.checked}
                </span>
              )}
            </div>
            <ul class="reasons">
              {facts.reasons.map((reason) => (
                <li>
                  <Icon name="check" size={16} />
                  {reason}
                </li>
              ))}
            </ul>
            {tied > 1 && <small>{tied} 天并列最高分，优先展示较早的一天</small>}
          </>
        ) : day.status === "可推荐" && facts.highlights.length > 0 ? (
          <ul class="highlights">
            {facts.highlights.slice(0, 3).map((text) => (
              <li>{text}</li>
            ))}
          </ul>
        ) : null}
        <DayNotes facts={facts} compact={!featured} />
        {!featured &&
          !facts.highlights.length &&
          !facts.tradeoffs.length &&
          !facts.blocked.length &&
          !facts.missing.length && <small>本次未启用筛选规则</small>}
      </div>
      <footer>
        <button
          type="button"
          class="text-button"
          onClick={open}
          aria-haspopup="dialog"
          aria-label={"查看依据 " + title}
        >
          查看依据 <Icon name="right" size={15} />
        </button>
        {toggle && <Check label="对比" checked={chosen} onChange={toggle} />}
      </footer>
    </article>
  );
}

function indexResults(report: WeddingReport) {
  const days = report.dates;
  const datesMap = new Map(days.map((d) => [d.date, d]));
  const best = report.recommendedDate
    ? datesMap.get(report.recommendedDate)
    : undefined;
  const byStatus: Record<Status, Candidate[]> = {
    可推荐: [],
    待核对: [],
    已排除: [],
  };
  for (const day of days) {
    if (day !== best) byStatus[day.status].push(day);
  }
  const counts = statuses.map(
    (s) => byStatus[s].length + Number(best?.status === s),
  );
  const pending = byStatus["待核对"][0];
  const ordered = [...datesMap.keys()].sort();
  const months = [...new Set(ordered.map((d) => d.slice(0, 7)))];
  const reasons = new Map<string, number>();
  if (!counts[0] && !pending)
    for (const d of days)
      for (const r of d.rows)
        if (r.level === "must" && r.value === 0)
          reasons.set(r.label, (reasons.get(r.label) ?? 0) + 1);
  return {
    datesMap,
    best,
    counts,
    ordered,
    months,
    byStatus,
    pending,
    reasons,
  };
}

function missingRule(day?: Candidate) {
  const missing = day?.rows.filter(
    (row) => row.level !== "off" && row.value === null,
  );
  return missing?.find((row) => row.level === "must") ?? missing?.[0];
}

export function Results({
  report,
  modify,
  initialDate,
}: {
  report: WeddingReport;
  modify: (options?: { rules: true; target?: Row; date?: string }) => void;
  initialDate?: string;
}) {
  const days = report.dates;
  const {
    datesMap,
    best,
    counts,
    ordered,
    months,
    byStatus,
    pending,
    reasons,
  } = useMemo(() => indexResults(report), [report]);
  const first = initialDate ? datesMap.get(initialDate) : undefined;
  const [filter, setFilter] = useState<Status>(
    (first && first !== best ? first.status : undefined) ??
      statuses.find((s) => byStatus[s].length) ??
      "可推荐",
  );
  const [limit, setLimit] = useState(6);
  const [open, setOpen] = useState<Candidate | undefined>(first);
  const [selected, setSelected] = useState<Candidate[]>([]);
  const [showCal, setShowCal] = useState(false);
  const [month, setMonth] = useState(
    (first ?? best)?.date.slice(0, 7) ?? months[0],
  );
  const filtered = byStatus[filter];
  const card = (day: Candidate) => (
    <DateCard
      key={day.date}
      day={day}
      featured={day === best}
      tied={report.tiedDates.length}
      open={() => setOpen(day)}
      chosen={selected.includes(day)}
      toggle={
        days.length === 1
          ? undefined
          : (checked) =>
              setSelected(
                checked
                  ? [...selected, day]
                  : selected.filter((d) => d !== day),
              )
      }
    />
  );
  return (
    <div class="results" id="results">
      <div class="result-heading">
        <div>
          <h1 tabIndex={-1}>婚期推荐</h1>
          <p>
            {ordered[0]}
            {days.length > 1 && " 至 " + ordered.at(-1)} · 核对 {days.length} 天
            {best && days.length > 1 && " · 推荐 " + counts[0] + " 天"}
          </p>
        </div>
        <button onClick={() => modify()}>
          <Icon name="tune" size={16} />
          修改条件
        </button>
      </div>
      {best ? (
        card(best)
      ) : (
        <section class="panel no-best">
          <h2>
            {counts[0]
              ? "暂时无法评分"
              : counts[1]
                ? "还需补充资料"
                : "没有符合全部必须条件的日期"}
          </h2>
          <p>
            {counts[0]
              ? "请启用筛选规则或补齐偏好资料，再比较日期。"
              : pending
                ? "有 " +
                  counts[1] +
                  " 天待核对，请补充" +
                  pending.rows
                    .filter((r) => r.level === "must" && r.value === null)
                    .map((r) =>
                      r.id === "parents" ? "父母生日" : r.label + "的日期",
                    )
                    .join("、") +
                  "。"
                : describeConflict(days) ||
                  Array.from(reasons)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 3)
                    .map(([label, n]) => "「" + label + "」排除 " + n + " 天")
                    .join("，")}
          </p>
          <button
            class="text-button"
            onClick={() =>
              modify({ rules: true, target: missingRule(pending ?? days[0]) })
            }
          >
            调整或补充条件 <Icon name="arrow" size={16} />
          </button>
        </section>
      )}
      {days.length > 1 && (
        <div class="result-tools">
          <div class="filters" role="group" aria-label="按核对结果筛选">
            {statuses.map((s) => (
              <button
                aria-pressed={s === filter}
                onClick={() => {
                  setFilter(s);
                  setLimit(6);
                }}
              >
                <i class={color(s)} />
                {s === "可推荐" && best ? "其他推荐" : s}
                <b>{byStatus[s].length}</b>
              </button>
            ))}
          </div>
          <button
            class="calendar-switch"
            aria-label={showCal ? "收起月历" : "按月查看"}
            aria-expanded={showCal}
            onClick={() => setShowCal(!showCal)}
          >
            <Icon name="calendar" size={16} />
            {showCal ? "收起月历" : "按月查看"}
          </button>
        </div>
      )}
      {showCal && (
        <section class="panel results-calendar">
          <Choice
            label="月历月份"
            value={month}
            options={months}
            set={setMonth}
          />
          <MonthGrid month={month} days={datesMap} pick={setOpen} />
        </section>
      )}
      {filtered.length ? (
        <div class="day-grid">{filtered.slice(0, limit).map(card)}</div>
      ) : (
        days.length > 1 && (
          <p class="panel empty-list">
            {filter === "可推荐" && best
              ? "本次只有首选日期符合全部必须条件。"
              : "当前没有" + filter + "的日期。"}
          </p>
        )
      )}
      {filtered.length > limit && (
        <button class="load-dates" onClick={() => setLimit(limit + 12)}>
          查看更多日期 · 还剩 {filtered.length - limit} 天{" "}
          <Icon name="chevron" size={16} />
        </button>
      )}
      {selected.length === 1 && (
        <div class="compare-hint" role="status">
          已选 {selected[0].date}，再选一天对比
          <button class="text-button" onClick={() => setSelected([])}>
            取消
          </button>
        </div>
      )}
      {open && (
        <ResultDialog
          title={dateText(open.date)}
          day={open}
          close={() => setOpen(undefined)}
        >
          <Checklist
            day={open}
            modify={() =>
              modify({
                rules: true,
                date: open.date,
                target: missingRule(open),
              })
            }
          />
        </ResultDialog>
      )}
      {selected.length === 2 && (
        <ResultDialog title="两日对比" close={() => setSelected([])}>
          <Compare a={selected[0]} b={selected[1]} />
        </ResultDialog>
      )}
    </div>
  );
}
