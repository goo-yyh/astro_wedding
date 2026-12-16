import {
  autoUpdate,
  computePosition,
  flip,
  offset,
  shift,
  size,
} from "@floating-ui/dom";
import type { ComponentChildren, TargetedKeyboardEvent } from "preact";
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "preact/hooks";
import {
  solar,
  two,
  intervals,
  selectDates,
  type DateWindow,
} from "./calendar";
import { Icon } from "./Icon";

export function Check({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      class="check"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span>
        <Icon name="check" size={14} />
      </span>
      {label}
    </button>
  );
}

export function Segments<T extends string>({
  label,
  options,
  value,
  set,
}: {
  label: string;
  options: readonly T[];
  value: T;
  set: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} class="segments">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => set(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

type Close = () => void;
export function Popup({
  label,
  trigger,
  children,
  type,
  disabled,
  errorId,
}: {
  label: string;
  trigger: ComponentChildren;
  children: (close: Close) => ComponentChildren;
  type: "listbox" | "dialog";
  disabled?: boolean;
  errorId?: string;
}) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  function close() {
    setOpen(false);
    anchor.current?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    if (!open) return;
    const button = anchor.current!,
      pop = panel.current!;
    const outside = (event: Event) => {
      if (!button.parentElement?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    let positioned = false;
    const stop = autoUpdate(button, pop, () => {
      void computePosition(button, pop, {
        strategy: "fixed",
        placement: "bottom-start",
        middleware: [
          offset(6),
          flip({ padding: 10 }),
          // On short screens let the calendar overlap its trigger so the
          // last week and the completion action stay in view together.
          shift({ padding: 10, crossAxis: type === "dialog" }),
          size({
            padding: 10,
            apply({ availableHeight }) {
              pop.style.maxHeight = Math.max(80, availableHeight) + "px";
            },
          }),
        ],
      }).then(({ x, y }) => {
        Object.assign(pop.style, {
          left: x + "px",
          top: y + "px",
          visibility: "visible",
        });
        if (!positioned && pop.isConnected) {
          positioned = true;
          const target =
            pop.querySelector<HTMLElement>(
              '[aria-selected="true"], [aria-pressed="true"], [data-default]',
            ) ?? pop.querySelector("button:enabled");
          target?.focus({ preventScroll: true });
          if (target && type === "listbox")
            pop.scrollTop =
              target.offsetTop - pop.clientHeight / 2 + target.offsetHeight / 2;
        }
      });
    });
    return () => {
      stop();
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  return (
    <div
      class={"popup " + type}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.stopPropagation();
          e.preventDefault();
          close();
        }
      }}
    >
      <button
        ref={anchor}
        class="trigger"
        type="button"
        aria-label={label}
        aria-invalid={errorId ? true : undefined}
        aria-describedby={errorId}
        aria-expanded={open}
        aria-haspopup={type}
        aria-controls={open ? id : undefined}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        {trigger}
      </button>
      {open && (
        <div ref={panel} id={id} role={type} aria-label={label} class="popover">
          {children(close)}
        </div>
      )}
    </div>
  );
}

export function Choice<T extends string>({
  label,
  value,
  options,
  set,
  placeholder,
  disabled,
  initial,
  errorId,
}: {
  label: string;
  value: T;
  options: readonly T[];
  set: (v: T) => void;
  placeholder?: string;
  disabled?: boolean;
  initial?: T;
  errorId?: string;
}) {
  const search = useRef({ text: "", time: 0 });
  function navigate(e: TargetedKeyboardEvent<HTMLDivElement>) {
    const buttons = Array.from(e.currentTarget.querySelectorAll("button"));
    const current = buttons.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    let next = current;
    switch (e.key) {
      case "ArrowDown":
        next++;
        break;
      case "ArrowUp":
        next--;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = buttons.length - 1;
        break;
      default:
        if (!/^\d$/.test(e.key)) return;
        const now = Date.now();
        const prefix =
          (now - search.current.time < 900 ? search.current.text : "") + e.key;
        search.current = { text: prefix, time: now };
        next = options.findIndex((option) => option.startsWith(prefix));
        if (next < 0) return;
    }
    e.preventDefault();
    buttons[next]?.focus({ preventScroll: true });
    buttons[next]?.scrollIntoView({ block: "nearest" });
  }
  return (
    <Popup
      label={label}
      type="listbox"
      errorId={errorId}
      disabled={disabled}
      trigger={
        <>
          <span class={value ? "" : "placeholder"}>{value || placeholder}</span>
          <Icon name="chevron" size={16} />
        </>
      }
    >
      {(close) => (
        <div onKeyDown={navigate}>
          {options.map((option) => (
            <button
              type="button"
              role="option"
              key={option}
              aria-selected={value === option}
              data-default={!value && option === initial ? "" : undefined}
              tabIndex={-1}
              onClick={() => {
                if (option !== value) set(option);
                close();
              }}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </Popup>
  );
}

export const numbered = (count: number, suffix: string, from = 1) =>
  Array.from({ length: count }, (_, index) => from + index + suffix);

function Calendar({
  value,
  set,
  monthOnly,
  min,
  marked,
}: {
  value: string;
  set: (day: string) => void;
  monthOnly: boolean;
  min: string;
  marked?: (date: string) => boolean;
}) {
  const [month, setMonth] = useState(value.slice(0, 7));
  const first = solar(month + "-01");
  const year = first.getYear(),
    number = first.getMonth();
  const count = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const move = (delta: number) =>
    setMonth(first.nextMonth(delta).toYmd().slice(0, 7));
  return (
    <div class="picker-body">
      <div class="title-row">
        <button
          type="button"
          aria-label="上个月"
          disabled={month === "1900-01"}
          onClick={() => move(-1)}
        >
          <Icon name="left" size={16} />
        </button>
        <Choice
          label="年份"
          value={year + "年"}
          options={numbered(201, "年", 1900)}
          set={(v) => setMonth(v.slice(0, 4) + month.slice(4))}
        />
        <Choice
          label="月份"
          value={number + "月"}
          options={numbered(12, "月")}
          set={(v) => setMonth(year + "-" + two(parseInt(v)))}
        />
        <button
          type="button"
          aria-label="下个月"
          disabled={month === "2100-12"}
          onClick={() => move(1)}
        >
          <Icon name="right" size={16} />
        </button>
      </div>
      {monthOnly ? (
        <button
          class="primary"
          type="button"
          onClick={() => set(month + "-01")}
        >
          选择 {year} 年 {number} 月
        </button>
      ) : (
        <div class="picker-grid">
          {Array.from("一二三四五六日", (d) => (
            <span>{d}</span>
          ))}
          {Array.from({ length: (first.getWeek() + 6) % 7 }, () => (
            <span />
          ))}
          {Array.from({ length: count }, (_, index) => {
            const date = month + "-" + two(index + 1);
            return (
              <button
                type="button"
                key={date}
                aria-label={date}
                aria-pressed={marked ? marked(date) : value === date}
                disabled={date < min}
                onClick={() => set(date)}
              >
                {index + 1}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DateField({
  label,
  value,
  set,
  monthOnly = false,
  min = "",
}: {
  label: string;
  value: string;
  set: (date: string) => void;
  monthOnly?: boolean;
  min?: string;
}) {
  return (
    <div class="date-field">
      <span>{label}</span>
      <Popup
        label={label}
        type="dialog"
        trigger={
          <>
            {value.slice(0, monthOnly ? 7 : 10).replaceAll("-", " / ")}
            <Icon name="calendar" size={18} />
          </>
        }
      >
        {(close) => (
          <Calendar
            value={value}
            monthOnly={monthOnly}
            min={min}
            set={(day) => {
              set(day);
              close();
            }}
          />
        )}
      </Popup>
    </div>
  );
}

function rangeLabel({ start, end }: DateWindow) {
  return start === end ? start : start + " 至 " + end;
}

function MultiCalendar({
  start,
  ranges,
  set,
  close,
}: {
  start: string;
  ranges: DateWindow[];
  set: (ranges: DateWindow[]) => void;
  close: Close;
}) {
  const [mode, setMode] = useState<"多选日期" | "连续区间">("多选日期");
  const [anchor, setAnchor] = useState<string>();
  return (
    <div class="multi-calendar">
      <Segments
        label="日期选择方式"
        options={["多选日期", "连续区间"] as const}
        value={mode}
        set={(next) => {
          setMode(next);
          setAnchor(undefined);
        }}
      />
      <Calendar
        value={ranges.at(-1)?.end ?? start}
        monthOnly={false}
        min=""
        marked={(day) =>
          day === anchor ||
          ranges.some(({ start, end }) => day >= start && day <= end)
        }
        set={(day) => {
          if (mode === "连续区间" && !anchor) {
            setAnchor(day);
            return;
          }
          set(selectDates(ranges, day, anchor));
          setAnchor(undefined);
        }}
      />
      <div class="picker-actions">
        <small aria-live="polite">
          {anchor
            ? anchor + " 起，选结束日"
            : mode === "连续区间"
              ? "依次选择起止日期"
              : "再点一次取消选择"}
        </small>
        {anchor ? (
          <button
            type="button"
            class="text-button"
            onClick={() => setAnchor(undefined)}
          >
            重选
          </button>
        ) : (
          <button type="button" class="primary" onClick={close}>
            完成
          </button>
        )}
      </div>
    </div>
  );
}

export function DateListField({
  label,
  value,
  start,
  set,
}: {
  label: string;
  value: string;
  start: string;
  set: (value: string) => void;
}) {
  const ranges = useMemo(() => intervals(value), [value]);
  const save = (next: DateWindow[]) => set(next.map(rangeLabel).join("，"));
  return (
    <div class="date-list">
      <Popup
        label={"添加" + label}
        type="dialog"
        trigger={
          <>
            <span class={ranges.length ? "" : "placeholder"}>
              {ranges.length
                ? "已选 " + ranges.length + " 项，继续添加"
                : "选择日期或区间"}
            </span>
            <Icon name="calendar" size={18} />
          </>
        }
      >
        {(close) => (
          <MultiCalendar
            start={start}
            ranges={ranges}
            set={save}
            close={close}
          />
        )}
      </Popup>
      {ranges.length > 0 && (
        <div class="date-chips" role="group" aria-label={label}>
          {ranges.map((range, i) => (
            <button
              key={rangeLabel(range)}
              type="button"
              aria-label={"移除 " + rangeLabel(range)}
              onClick={() => save(ranges.filter((_, j) => j !== i))}
            >
              {rangeLabel(range)} <Icon name="close" size={14} />
            </button>
          ))}
          {ranges.length > 1 && (
            <button type="button" class="text-button" onClick={() => save([])}>
              清空
            </button>
          )}
        </div>
      )}
    </div>
  );
}
