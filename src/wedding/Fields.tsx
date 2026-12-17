import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { LunarYear, LunarMonth } from "lunar-typescript";
import { birthday, two, groups, ids, rules, levels } from "./calendar";
import type {
  Birth,
  Level,
  Settings,
  RuleId,
  Schedule,
  Parent,
} from "./calendar";
import { Icon } from "./Icon";
import {
  Choice,
  Check,
  Segments,
  DateListField,
  Popup,
  numbered,
} from "./Controls";

const lunarDays = Array.from({ length: 30 }, (_, i) =>
  i === 19
    ? "二十"
    : i === 29
      ? "三十"
      : ["初", "十", "廿"][Math.floor(i / 10)] + "一二三四五六七八九十"[i % 10],
);

export function BirthField({
  label,
  birth,
  onChange,
  max,
  error,
}: {
  label: string;
  birth: Birth;
  onChange: (b: Birth) => void;
  max: string;
  error?: string;
}) {
  const [year, month, day] = birth.value.split("-").map(Number);
  const lunar = birth.kind === "农历";
  const leap = lunar && year ? LunarYear.fromYear(year).getLeapMonth() : 0;
  const months = numbered(12, "月");
  if (leap) months.splice(leap, 0, "闰" + leap + "月");
  const count =
    year && month
      ? lunar
        ? (LunarMonth.fromYm(
            year,
            birth.leap ? -month : month,
          )?.getDayCount() ?? 30)
        : new Date(Date.UTC(year, month, 0)).getUTCDate()
      : 0;
  const days = lunar ? lunarDays.slice(0, count) : numbered(count, "日");
  function change(y: number, m = 0, d = 0, isLeap = false) {
    onChange({
      ...birth,
      value: [y, m ? two(m) : "", d ? two(d) : ""].join("-"),
      leap: isLeap,
    });
  }
  const invalid = !year ? "year" : !month ? "month" : "day";
  const full = day && day <= count ? birthday(birth) : null;
  return (
    <fieldset class="birth">
      <legend>{label}生日</legend>
      <Segments
        label={label + "历法"}
        options={["公历", "农历"] as const}
        value={birth.kind}
        set={(kind) => {
          if (kind !== birth.kind) onChange({ kind, value: "", leap: false });
        }}
      />
      <div class="birth-controls">
        <Choice
          label={label + "出生年份"}
          errorId={error && invalid === "year" ? "form-error" : undefined}
          value={year ? year + "年" : ""}
          placeholder="年"
          initial="1995年"
          options={numbered(+max.slice(0, 4) - 1899, "年", 1900).reverse()}
          set={(v) => change(parseInt(v))}
        />
        <Choice
          label={label + "出生月份"}
          errorId={error && invalid === "month" ? "form-error" : undefined}
          value={month ? (birth.leap ? "闰" : "") + month + "月" : ""}
          placeholder="月"
          disabled={!year}
          options={months}
          set={(v) =>
            change(year, parseInt(v.replace("闰", "")), 0, v.startsWith("闰"))
          }
        />
        <Choice
          label={label + "出生日"}
          errorId={error && invalid === "day" ? "form-error" : undefined}
          value={days[day - 1] ?? ""}
          placeholder="日"
          disabled={!month}
          options={days}
          set={(v) => change(year, month, days.indexOf(v) + 1, birth.leap)}
        />
      </div>
      {error && (
        <small class="error" id="form-error" role="alert">
          {error}
        </small>
      )}
      {full && !error && (
        <small>
          属{full.getYearShengXiao()} ·{" "}
          {lunar
            ? "公历 " + full.getSolar().toYmd()
            : "农历 " +
              full.getMonthInChinese() +
              "月" +
              full.getDayInChinese()}
        </small>
      )}
    </fieldset>
  );
}

function MonthDayPicker({
  parent,
  pick,
}: {
  parent: Parent;
  pick: (value: string) => void;
}) {
  const [savedMonth, savedDay] = parent.value.split("-").map(Number);
  const [month, setMonth] = useState(savedMonth);
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const selected = grid.current?.querySelector<HTMLButtonElement>(
      '[aria-pressed="true"]',
    );
    (selected ?? grid.current?.querySelector("button"))?.focus({
      preventScroll: true,
    });
  }, [month]);
  // Without a birth year February 29 is a valid choice.
  const options = !month
    ? numbered(12, "月")
    : parent.kind === "公历"
      ? numbered(new Date(Date.UTC(2000, month, 0)).getUTCDate(), "日")
      : lunarDays;
  return (
    <div class="month-day">
      <div class="title-row">
        {month ? (
          <button type="button" class="text-button" onClick={() => setMonth(0)}>
            <Icon name="left" size={16} />
            {month}月
          </button>
        ) : (
          <span>选择月份</span>
        )}
        {parent.value && (
          <button type="button" class="text-button" onClick={() => pick("")}>
            清空
          </button>
        )}
      </div>
      <div ref={grid} class={month ? "picker-grid days" : "picker-grid months"}>
        {options.map((option, i) => (
          <button
            type="button"
            key={option}
            aria-pressed={
              month
                ? month === savedMonth && savedDay === i + 1
                : savedMonth === i + 1
            }
            onClick={() =>
              month ? pick(two(month) + "-" + two(i + 1)) : setMonth(i + 1)
            }
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function ParentBirthday({
  parent,
  set,
}: {
  parent: Parent;
  set: (value: string) => void;
}) {
  const [month, day] = parent.value.split("-").map(Number);
  return (
    <Popup
      label={parent.name + "生日月日"}
      type="dialog"
      disabled={!parent.enabled}
      trigger={
        <>
          {parent.value ? (
            month +
            "月" +
            (parent.kind === "公历" ? day + "日" : lunarDays[day - 1])
          ) : (
            <span class="placeholder">选择月日</span>
          )}
          <Icon name="calendar" size={16} />
        </>
      }
    >
      {(close) => (
        <MonthDayPicker
          parent={parent}
          pick={(value) => {
            set(value);
            close();
          }}
        />
      )}
    </Popup>
  );
}

function ScheduleName({
  value,
  set,
}: {
  value: string;
  set: (name: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const editor = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!editing) return;
    editor.current?.focus();
    window.getSelection()?.selectAllChildren(editor.current!);
  }, [editing]);

  if (!editing)
    return (
      <button
        ref={trigger}
        type="button"
        class="schedule-name"
        aria-label={"编辑安排名称 " + value}
        onClick={() => setEditing(true)}
      >
        <span>{value}</span>
        <Icon name="edit" size={16} />
      </button>
    );
  return (
    <span
      ref={editor}
      class="schedule-name"
      role="textbox"
      aria-label="安排名称"
      tabIndex={0}
      contentEditable="plaintext-only"
      enterkeyhint="done"
      onKeyDown={(e) => {
        if (e.isComposing || (e.key !== "Enter" && e.key !== "Escape")) return;
        e.preventDefault();
        if (e.key === "Escape") e.currentTarget.textContent = value;
        e.currentTarget.blur();
        requestAnimationFrame(() =>
          trigger.current?.focus({ preventScroll: true }),
        );
      }}
      onBlur={(e) => {
        const name = (e.currentTarget.textContent ?? "")
          .replace(/\s+/g, " ")
          .trim();
        if (name) set(Array.from(name).slice(0, 80).join(""));
        setEditing(false);
      }}
    >
      {value}
    </span>
  );
}

function LevelSelect({
  value,
  set,
  label,
}: {
  value: Level;
  set: (v: Level) => void;
  label: string;
}) {
  return (
    <Choice
      label={label + "要求"}
      options={Object.values(levels)}
      value={levels[value]}
      set={(v) =>
        set((Object.keys(levels) as Level[]).find((k) => levels[k] === v)!)
      }
    />
  );
}

function weekdaySummary(days: number[]) {
  if (!days.length) return "未选择星期";
  if (days.length === 7) return "星期不限";
  if (days.length > 2) return `已选每周 ${days.length} 天`;
  return [1, 2, 3, 4, 5, 6, 0]
    .filter((day) => days.includes(day))
    .map((day) => "周" + "日一二三四五六"[day])
    .join("、");
}

function RuleStatus({ choices }: { choices: Level[] }) {
  const must = choices.filter((v) => v === "must").length;
  const prefer = choices.filter((v) => v === "prefer").length;
  if (!must && !prefer)
    return <span class="rule-status off">{levels.off}</span>;
  const mixed = must + prefer !== choices.length || (must > 0 && prefer > 0);
  return (
    <span class="rule-status">
      {must > 0 && (
        <span class="must">{mixed ? `${must} 项必须` : levels.must}</span>
      )}
      {prefer > 0 && <span>{mixed ? `${prefer} 项偏好` : levels.prefer}</span>}
    </span>
  );
}

export function SettingsForm({
  s,
  update,
  start,
  weekError,
}: {
  weekError?: string;
  s: Settings;
  update: (s: Settings) => void;
  start: string;
}) {
  const setLevel = (id: RuleId, level: Level) =>
    update({ ...s, levels: { ...s.levels, [id]: level } });
  const schedule = (key: string, v: Partial<Schedule>) =>
    update({
      ...s,
      schedules: s.schedules.map((x) => (x.key === key ? { ...x, ...v } : x)),
    });
  const addSchedule = (name: string, include: boolean) =>
    update({
      ...s,
      schedules: [
        ...s.schedules,
        { key: crypto.randomUUID(), name, include, level: "must", dates: "" },
      ],
    });
  const enabled = s.schedules.filter((item) => item.level !== "off");
  const blocked = enabled.filter((item) => !item.include).length;
  const available = enabled.length - blocked;
  const familyRules = [];
  if (s.levels.parents !== "off") familyRules.push("避开父母生日");
  if (blocked) familyRules.push(`${blocked} 项避让安排`);
  const monthRule =
    s.levels.month === "must" && !s.small
      ? "按新娘生肖选大利月"
      : "按新娘生肖选大利月、小利月";
  const hints = [
    "黄历标明当天适合结婚",
    "避开与两人属相相冲的日子",
    monthRule,
    "核对三娘煞、杨公忌、不将日等",
    familyRules.join(" · ") || "避开父母生日或家人不便的日期",
    [
      s.levels.week === "off" ? "婚礼星期" : weekdaySummary(s.weekdays),
      available ? `${available} 项可用档期` : "可添加酒店或亲友档期",
    ].join(" · "),
  ];
  return (
    <div class="advanced">
      {groups.map((group, g) => {
        const groupRules = ids.filter((id) => rules[id][1] === g);
        const schedules = s.schedules.filter((x) => (x.include ? 5 : 4) === g);
        const choices = [
          ...groupRules.map((id) => s.levels[id]),
          ...schedules.map((item) => item.level),
        ];
        return (
          <details class="rule-group" id={"group-" + g} key={group}>
            <summary>
              <Icon name="chevron" size={16} />
              <span class="rule-name">{group}</span>
              <span class="rule-hint">{hints[g]}</span>
              <RuleStatus choices={choices} />
            </summary>
            <div class="rule-options">
              {groupRules.map((id) => (
                <div class="rule-line">
                  <span>{rules[id][0]}</span>
                  <LevelSelect
                    value={s.levels[id]}
                    set={(v) => setLevel(id, v)}
                    label={rules[id][0]}
                  />
                </div>
              ))}
              {g === 2 && s.levels.month === "must" && (
                <Check
                  label="也接受小利月"
                  checked={s.small}
                  onChange={(small) => update({ ...s, small })}
                />
              )}
              {g === 5 && weekError && (
                <small id="form-error" class="error" role="alert">
                  {weekError}
                </small>
              )}
              {g === 5 && s.levels.week !== "off" && (
                <div class="week-picks" id="entry-week">
                  {[1, 2, 3, 4, 5, 6, 0].map((n) => (
                    <Check
                      label={"周" + "日一二三四五六"[n]}
                      checked={s.weekdays.includes(n)}
                      onChange={(checked) =>
                        update({
                          ...s,
                          weekdays: checked
                            ? [...s.weekdays, n]
                            : s.weekdays.filter((x) => x !== n),
                        })
                      }
                    />
                  ))}
                </div>
              )}
              {g === 4 && s.levels.parents !== "off" && (
                <div class="family" id="entry-parents">
                  <small>勾选需要核对的家人。不知道生日可暂时留空。</small>
                  {s.parents.map((p, i) => {
                    const edit = (v: Partial<typeof p>) =>
                      update({
                        ...s,
                        parents: s.parents.map((a, j) =>
                          j === i ? { ...a, ...v } : a,
                        ),
                      });
                    return (
                      <div
                        class="family-row"
                        key={p.name}
                        data-incomplete={p.enabled && !p.value ? "" : undefined}
                      >
                        <Check
                          label={p.name}
                          checked={p.enabled}
                          onChange={(enabled) => edit({ enabled })}
                        />
                        <Choice
                          label={p.name + "生日历法"}
                          value={p.kind}
                          options={["公历", "农历", "闰月"] as const}
                          disabled={!p.enabled}
                          set={(kind) => edit({ kind, value: "" })}
                        />
                        <ParentBirthday
                          parent={p}
                          set={(value) => edit({ value })}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
              {(g === 4 || g === 5) && (
                <>
                  {schedules.map((x) => (
                    <div class="schedule" id={"entry-" + x.key} key={x.key}>
                      <ScheduleName
                        value={x.name}
                        set={(name) => schedule(x.key, { name })}
                      />
                      <LevelSelect
                        value={x.level}
                        set={(v) => schedule(x.key, { level: v })}
                        label={x.name}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          update({
                            ...s,
                            schedules: s.schedules.filter(
                              (a) => a.key !== x.key,
                            ),
                          })
                        }
                      >
                        移除
                      </button>
                      <DateListField
                        label={x.name + "日期"}
                        start={start}
                        value={x.dates}
                        set={(dates) => schedule(x.key, { dates })}
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    class="text-button"
                    onClick={() =>
                      addSchedule(
                        g === 4 ? "家庭避让日" : "酒店可用档期",
                        g === 5,
                      )
                    }
                  >
                    {g === 4
                      ? "＋ 添加不可用日期"
                      : "＋ 添加场地或亲友可用日期"}
                  </button>
                </>
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}
