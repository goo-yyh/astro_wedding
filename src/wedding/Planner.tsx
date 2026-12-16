import { DateField, DateListField, Segments } from "./Controls";
import { Icon } from "./Icon";
import { Guide } from "./Guide";
import { useState, useEffect, useMemo } from "preact/hooks";
import {
  today,
  birthday,
  calculate,
  dateRange,
  initialSettings,
  intervals,
  solar,
  two,
  levels,
  ids,
  type Birth,
  rules,
  type Row,
  type DateWindow,
  dateReport,
  type WeddingReport,
} from "./calendar";
import { BirthField, SettingsForm } from "./Fields";
import { Results } from "./Results";
const modes = ["半年内", "一年内", "选月份", "自定义", "指定日期"] as const;
type Mode = (typeof modes)[number];
type FormError = {
  field: "bride" | "groom" | "dates" | "week" | "form";
  message: string;
};
const blank: Birth = { kind: "公历", value: "", leap: false };
function Almanac({ now }: { now: string }) {
  const [offset, setOffset] = useState(0);
  const day = solar(now).next(offset),
    l = day.getLunar();
  return (
    <section class="almanac" aria-label="黄历速览">
      <div class="almanac-top">
        <span>
          <Icon name="book" size={17} /> 黄历速览
        </span>
        <span>
          {day.getYear()} 年 {day.getMonth()} 月
        </span>
      </div>
      <div class="almanac-body">
        <div class="almanac-date">
          <span>星期{"日一二三四五六"[day.getWeek()]}</span>
          <strong>{two(day.getDay())}</strong>
          <div class="lunar-date">
            农历{l.getMonthInChinese()}月{l.getDayInChinese()}
          </div>
        </div>
        <p class="day-pillar">
          {l.getYearInGanZhi()}年　{l.getMonthInGanZhi()}月　
          {l.getDayInGanZhi()}日
        </p>
        <div class="yi-ji">
          <b>宜</b>
          <span>{l.getDayYi().slice(0, 4).join("　")}</span>
        </div>
        <div class="yi-ji">
          <b>忌</b>
          <span>{l.getDayJi().slice(0, 4).join("　")}</span>
        </div>
      </div>
      <div class="almanac-nav">
        <button aria-label="前一天" onClick={() => setOffset(offset - 1)}>
          <Icon name="left" size={17} />
        </button>
        <button onClick={() => setOffset(0)}>
          {offset === 0 ? "今天" : "返回今日"}
        </button>
        <button aria-label="后一天" onClick={() => setOffset(offset + 1)}>
          <Icon name="right" size={17} />
        </button>
      </div>
    </section>
  );
}
export default function Planner() {
  const [bride, setBride] = useState<Birth>({ ...blank }),
    [groom, setGroom] = useState<Birth>({ ...blank });
  const [now] = useState(today);
  const [initial] = useState(() => solar(now).next(1).toYmd());
  const [mode, setMode] = useState<Mode>("半年内");
  const [month, setMonth] = useState(initial.slice(0, 7) + "-01");
  const [custom, setCustom] = useState<DateWindow>();
  const [list, setList] = useState("");
  const { start, end } = useMemo(() => {
    if (mode === "选月份")
      return { start: month, end: solar(month).nextMonth(1).next(-1).toYmd() };
    if (mode === "自定义" && custom) return custom;
    if (mode === "指定日期")
      return { start: intervals(list)[0]?.start ?? initial, end: initial };
    return {
      start: initial,
      end: solar(initial)
        .next(mode === "一年内" ? 364 : 179)
        .toYmd(),
    };
  }, [mode, month, custom, list, initial]);
  const [settings, update] = useState(initialSettings),
    [advanced, setAdvanced] = useState(true),
    [error, setError] = useState<FormError>(),
    [busy, setBusy] = useState(false);
  const [results, setResults] = useState<WeddingReport | null>(null),
    [remember, setRemember] = useState(""),
    [guide, setGuide] = useState(false),
    [ready, setReady] = useState(false);
  useEffect(() => {
    const nav = () => {
      if (location.hash === "#guide")
        document
          .querySelector<HTMLDialogElement>("#results dialog[open]")
          ?.close();
      setGuide(location.hash === "#guide");
      window.scrollTo(0, 0);
    };
    setReady(true);
    if (location.hash === "#guide") nav();
    // Keep the current form in memory when reading the guide in this tab.
    const guideLink = document.querySelector<HTMLAnchorElement>(
      '[data-page="guide"]',
    );
    const openGuide = (event: MouseEvent) => {
      if (
        event.button ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      event.preventDefault();
      location.hash = "guide";
    };
    guideLink?.addEventListener("click", openGuide);
    window.addEventListener("hashchange", nav);
    return () => {
      guideLink?.removeEventListener("click", openGuide);
      window.removeEventListener("hashchange", nav);
    };
  }, []);

  function changeMode(next: Mode) {
    if (next === mode) return;
    if (next === "自定义" && !custom && mode !== "指定日期")
      setCustom({ start, end });
    setMode(next);
    if (error?.field === "dates") setError(undefined);
  }
  function changeRange(range: DateWindow) {
    setCustom(range);
    setMode("自定义");
    if (error?.field === "dates") setError(undefined);
  }
  function openSettings(target?: Pick<Row, "id" | "group">) {
    setAdvanced(true);
    requestAnimationFrame(() => {
      const section = document.getElementById("settings");
      if (!target) {
        section?.scrollIntoView({ block: "start" });
        return;
      }
      const group = document.getElementById(
        "group-" + target.group,
      ) as HTMLDetailsElement | null;
      if (group) group.open = true;
      const entry = document.getElementById("entry-" + target.id);
      const button =
        entry?.querySelector<HTMLElement>(
          "[data-incomplete] .dialog > .trigger, .date-list .dialog > .trigger",
        ) ??
        entry?.querySelector<HTMLElement>("button:enabled") ??
        group?.querySelector("summary");
      button?.focus({ preventScroll: true });
      (button ?? group ?? section)?.scrollIntoView({ block: "center" });
    });
  }
  function fail(field: FormError["field"], message: string) {
    setError({ field, message });
    requestAnimationFrame(() => {
      const control =
        document.querySelector<HTMLElement>('.planner [aria-invalid="true"]') ??
        document.getElementById("form-error");
      control?.focus({ preventScroll: true });
      control?.scrollIntoView({ block: "center" });
    });
  }
  async function submit(e: Event) {
    e.preventDefault();
    if (busy) return;
    for (const [field, b] of [
      ["bride", bride],
      ["groom", groom],
    ] as const) {
      if (!b.value || b.value.endsWith("-"))
        return fail(field, "请选择完整的出生年月日。");
      if (birthday(b).getSolar().toYmd() > now)
        return fail(field, "生日不能晚于今天。");
    }
    let dates: string[];
    try {
      if (mode === "指定日期") {
        const windows = intervals(list);
        if (windows.length > 100) throw Error("指定日期最多选择 100 项。");
        dates = [...new Set(windows.flatMap((w) => dateRange(w.start, w.end)))];
        if (!dates.length || dates.length > 731)
          throw Error("请选择 1 至 731 个候选日期。");
      } else dates = dateRange(start, end);
    } catch (err) {
      return fail("dates", (err as Error).message);
    }
    if (settings.levels.week !== "off" && !settings.weekdays.length) {
      setError({
        field: "week",
        message: "请至少选中一周中的一天，或将婚礼星期设为「不考虑」。",
      });
      openSettings({ group: rules.week[1], id: "week" });
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      const data = calculate(dates, bride, groom, settings);
      setResults(dateReport(data));
      window.scrollTo(0, 0);
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>("#results h1")
          ?.focus({ preventScroll: true }),
      );
    } catch (err) {
      fail("form", (err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const active = ids.filter((id) => settings.levels[id] !== "off");
  const count = (l: string) =>
    active.filter((id) => settings.levels[id] === l).length +
    settings.schedules.filter((x) => x.level === l).length;
  return (
    <main class="wrap" id="calculator">
      {guide && (
        <Guide
          close={() => {
            location.hash = "calculator";
          }}
        />
      )}
      <div hidden={guide}>
        {results ? (
          <Results
            report={results}
            initialDate={remember}
            modify={(options) => {
              setRemember(options?.date ?? "");
              setResults(null);
              if (options?.rules) openSettings(options.target);
              else window.scrollTo(0, 0);
            }}
          />
        ) : (
          <div class="workspace">
            <h1 class="visually-hidden">
              婚期计算器 · 按新人生日和家庭档期筛选结婚日期
            </h1>
            <form
              class="panel planner"
              aria-label="婚期测算"
              onSubmit={submit}
              aria-busy={busy}
              inert={busy}
            >
              <div class="section-title">
                <span class="section-icon">
                  <Icon name="people" />
                </span>
                <h2>新人生日</h2>
              </div>
              <div class="birth-grid">
                <BirthField
                  label="新娘"
                  birth={bride}
                  error={error?.field === "bride" ? error.message : undefined}
                  onChange={(b) => {
                    setBride(b);
                    if (error?.field === "bride") setError(undefined);
                  }}
                  max={now}
                />
                <BirthField
                  label="新郎"
                  birth={groom}
                  error={error?.field === "groom" ? error.message : undefined}
                  onChange={(b) => {
                    setGroom(b);
                    if (error?.field === "groom") setError(undefined);
                  }}
                  max={now}
                />
              </div>
              <section class="form-section">
                <div class="section-title">
                  <span class="section-icon">
                    <Icon name="calendar" />
                  </span>
                  <h2>婚期范围</h2>
                </div>
                <div class="modes">
                  <Segments
                    label="婚期范围"
                    options={modes}
                    value={mode}
                    set={changeMode}
                  />
                </div>
                {mode === "指定日期" ? (
                  <div class="specified">
                    候选日期
                    <DateListField
                      label="候选日期"
                      start={start}
                      value={list}
                      set={(value) => {
                        setList(value);
                        if (error?.field === "dates") setError(undefined);
                      }}
                    />
                  </div>
                ) : mode === "选月份" ? (
                  <DateField
                    label="举办月份"
                    monthOnly
                    value={start}
                    set={setMonth}
                  />
                ) : (
                  <div class="date-range">
                    <DateField
                      label="开始日期"
                      value={ready ? start : ""}
                      set={(day) =>
                        changeRange({ start: day, end: day > end ? day : end })
                      }
                    />
                    <span>至</span>
                    <DateField
                      label="结束日期"
                      min={start}
                      value={ready ? end : ""}
                      set={(day) => changeRange({ start, end: day })}
                    />
                  </div>
                )}
                {error?.field === "dates" && (
                  <p class="error" role="alert" id="form-error" tabIndex={-1}>
                    {error.message}
                  </p>
                )}
              </section>
              <section
                class="settings"
                id="settings"
                aria-label="规则与家庭安排"
              >
                <button
                  class="settings-toggle"
                  type="button"
                  aria-expanded={advanced}
                  onClick={() => setAdvanced(!advanced)}
                >
                  <Icon name="tune" />
                  <span class="settings-heading">
                    <strong>规则与家庭安排</strong>
                    <small>
                      {count("must")} 项必须满足 · {count("prefer")} 项偏好
                    </small>
                  </span>
                  <span class="toggle-action">
                    {advanced ? "收起" : "展开"}{" "}
                    <Icon name="chevron" size={15} />
                  </span>
                </button>
                {advanced && (
                  <SettingsForm
                    s={settings}
                    update={(next) => {
                      update(next);
                      if (
                        error?.field === "week" &&
                        (next.weekdays.length || next.levels.week === "off")
                      )
                        setError(undefined);
                    }}
                    start={start}
                    weekError={
                      error?.field === "week" ? error.message : undefined
                    }
                  />
                )}
              </section>
              {error?.field === "form" && (
                <p class="error" role="alert" id="form-error" tabIndex={-1}>
                  {error.message}
                </p>
              )}
              <div class="calc-action">
                <button
                  type="submit"
                  class="primary calc"
                  disabled={busy || !ready}
                >
                  {busy ? "正在核对日期…" : "开始测算"}
                  <Icon name="arrow" size={18} />
                </button>
              </div>
            </form>
            <aside>
              {ready ? (
                <Almanac now={now} />
              ) : (
                <div class="almanac placeholder-day" aria-hidden="true" />
              )}
              <section class="side-rules">
                <div class="title-row">
                  <h2>如何筛选日期</h2>
                  <Icon name="tune" size={17} />
                </div>
                <div>
                  <b class="required">{levels.must}</b>
                  <span>排除不符合的日期</span>
                </div>
                <div>
                  <b>{levels.prefer}</b>
                  <span>用于评分和排序</span>
                </div>
                <div>
                  <b>未启用</b>
                  <span>不参与筛选和评分</span>
                </div>
                <button class="text-button" onClick={() => openSettings()}>
                  调整择日规则 <Icon name="arrow" size={14} />
                </button>
              </section>
              <section class="side-rules reference">
                <h2>婚期怎么选？</h2>
                <p>
                  先确定可用档期，再按公历或农历生日核对生肖和行嫁月。选出两天，即可逐项对比。生日只在本机处理。
                </p>
                <a href="/wedding-dates/2027/" target="_blank" rel="noopener">
                  2027 年周末宜嫁娶日期表 <Icon name="arrow" size={14} />
                </a>
              </section>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
