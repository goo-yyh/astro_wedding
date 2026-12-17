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

test("默认仅核对宜嫁娶、生肖避冲和周末，行嫁月及传统择日按需逐项开启", () => {
  const settings = initialSettings();
  assert.deepEqual(settings.levels, {
    yi: "must",
    clash: "must",
    month: "off",
    san: "off",
    yang: "off",
    li: "off",
    jue: "off",
    bu: "off",
    star: "off",
    parents: "off",
    week: "prefer",
  });
  assert.deepEqual(settings.weekdays, [0, 6]);
  const initial = summary(settings);
  assert.equal(initial.must, 2);
  assert.equal(initial.checked, 1);
  assert.deepEqual(initial.reasons, [
    "黄历宜嫁娶 · 不冲双方生肖",
    "符合所选星期",
  ]);
  assert.deepEqual(initial.tradeoffs, []);

  settings.levels.month = "prefer";
  assert.equal(summary(settings).checked, 2);
  settings.levels.month = "off";
  assert.deepEqual(summary(settings), initial);
});

test("首选依据只展示启用且实际符合的条件", () => {
  const settings = initialSettings();
  settings.levels.yi = "off";
  settings.levels.month = "prefer";
  settings.levels.parents = "prefer";
  const result = summary(settings);
  assert.equal(result.must, 1);
  assert.equal(result.matched, 2);
  assert.equal(result.checked, 2);
  assert.deepEqual(result.missing, ["父母生日"]);
  assert.match(result.reasons.join(" "), /新娘大利月/);
  assert.doesNotMatch(result.reasons.join(" "), /黄历宜嫁娶|父母生日/);
});

test("小利月部分符合时保留说明，不算作大利月或全部符合", () => {
  const settings = initialSettings();
  settings.levels.month = "prefer";
  const result = summary(settings, "2027-02-06");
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
