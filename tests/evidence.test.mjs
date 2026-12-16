import test from "node:test";
import assert from "node:assert/strict";
import { calculate, initialSettings } from "../src/wedding/calendar.ts";
import { evidence } from "../src/wedding/evidence.ts";

function summary(settings, date = "2027-07-04") {
  const [day] = calculate(
    [date],
    { kind: "公历", value: "1996-05-12", leap: false },
    { kind: "农历", value: "1993-03-08", leap: true },
    settings,
  );
  return evidence(day);
}

test("首选依据只展示启用且实际符合的条件", () => {
  const settings = initialSettings();
  settings.levels.yi = "off";
  settings.levels.parents = "prefer";
  const result = summary(settings);
  assert.equal(result.must, 1);
  assert.equal(result.matched, 8);
  assert.equal(result.checked, 8);
  assert.deepEqual(result.missing, ["父母生日"]);
  assert.match(result.reasons.join(" "), /新娘大利月/);
  assert.doesNotMatch(result.reasons.join(" "), /黄历宜嫁娶|父母生日/);
});

test("小利月部分符合时保留说明，不算作大利月或全部符合", () => {
  const result = summary(initialSettings(), "2027-02-06");
  assert.ok(result.tradeoffs.includes("小利月，部分符合"));
  assert.doesNotMatch(result.highlights.join(" "), /大利月/);
  assert.ok(result.checked > result.matched);
});

test("档期冲突和缺少日期分别列出，不能误标为优点", () => {
  const settings = initialSettings();
  settings.schedules = [
    {
      key: "a",
      name: "婚宴厅",
      level: "must",
      include: true,
      dates: "2027-07-05",
    },
    { key: "b", name: "亲友档期", level: "prefer", include: true, dates: "" },
  ];
  const result = summary(settings);
  assert.deepEqual(result.blocked, ["婚宴厅 · 不在可用档期内"]);
  assert.deepEqual(result.missing, ["亲友档期"]);
  assert.doesNotMatch(result.highlights.join(" "), /婚宴厅|亲友档期/);
});
