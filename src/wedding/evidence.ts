import type { Candidate, Row } from "./calendar";

function matched(row: Row) {
  switch (row.id) {
    case "yi":
      return "黄历宜嫁娶";
    case "clash":
      return "不冲双方生肖";
    case "month":
      return row.detail.endsWith("小利月") ? "新娘小利月" : "新娘大利月";
    case "week":
      return "符合所选星期";
    case "bu":
      return "不将日";
    case "star":
      return row.detail.replace("当日为", "");
    case "parents":
      return "避开父母生日";
    default:
      return row.group >= 4 ? row.label + "已满足" : row.label;
  }
}

function issue(row: Row) {
  switch (row.id) {
    case "yi":
      return row.detail;
    case "clash":
      return "与新人生肖相冲";
    case "month":
      return row.value === 0.5 ? "小利月，部分符合" : "不在所选行嫁月";
    case "san":
      return "逢三娘煞";
    case "yang":
      return "逢杨公忌";
    case "li":
      return "逢四离日";
    case "jue":
      return "逢四绝日";
    case "bu":
      return "黄历未列「不将」";
    case "star":
      return row.detail.replace("当日为", "建除为");
    case "parents":
      return row.detail.split(" · ").at(-1)!;
    case "week":
      return "星期不符";
    default:
      return row.label + " · " + row.detail;
  }
}

export function evidence(day: Candidate) {
  const rows = day.rows.filter((r) => r.level !== "off");
  const must = rows.filter((r) => r.level === "must");
  const preferences = rows.filter(
    (r) => r.level === "prefer" && r.value !== null,
  );
  const passed = rows.filter((r) => r.value === 1);
  const practical = passed.filter((r) => r.group >= 4);
  const traditional = passed.filter((r) => r.group < 2);
  const favorable = passed.filter((r) =>
    ["month", "bu", "star"].includes(r.id),
  );
  const avoided = passed.filter((r) =>
    ["san", "yang", "li", "jue"].includes(r.id),
  );
  // Put the factors that distinguish dates ahead of shared prerequisites.
  const highlights = [
    ...practical.filter((r) => r.id !== "week"),
    ...favorable,
    ...practical.filter((r) => r.id === "week"),
    ...traditional,
    ...avoided,
  ].map(matched);
  const reasons = [traditional, favorable, practical]
    .filter((group) => group.length)
    .map(
      (group) =>
        group.slice(0, 3).map(matched).join(" · ") +
        (group.length > 3 ? "等 " + group.length + " 项" : ""),
    );
  if (avoided.length)
    reasons.push(
      "避开" + avoided.map((r) => r.label.replace(/^避开/, "")).join("、"),
    );
  return {
    highlights,
    reasons,
    must: must.length,
    checked: preferences.length,
    matched: preferences.filter((r) => r.value === 1).length,
    blocked: must.filter((r) => r.value === 0).map(issue),
    missing: rows
      .filter((r) => r.value === null)
      .map((r) => (r.id === "parents" ? "父母生日" : r.label)),
    tradeoffs: preferences.filter((r) => r.value !== 1).map(issue),
  };
}
