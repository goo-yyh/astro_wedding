// Run with playwright-cli run-code --filename=scripts/verify-flow.js on a local preview.
// prettier-ignore
async (page) => {
  if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(page.url()))
    throw Error("请先打开本地婚期预览页");
  const check = (ok, message) => {
    if (!ok) throw Error(message);
  };
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const toggle = (name) =>
    page.getByRole("checkbox", { name, exact: true }).click();
  const rule = (name) =>
    page.locator(".rule-group > summary").filter({ hasText: name }).click();
  const select = async (label, name) => {
    await click(label);
    await page.getByRole("option", { name, exact: true }).click();
  };
  const focus = async (label) =>
    page.waitForFunction(
      (expected) =>
        document.activeElement?.getAttribute("aria-label") === expected,
      label,
    );
  const matches = async (selector, text) => {
    await page.locator(selector).filter({ hasText: text }).first().waitFor();
  };
  const fits = async () =>
    check(
      await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll("dialog[open]"),
        ].every((el) => el.scrollWidth <= el.clientWidth),
      ),
      "页面或弹窗横向溢出",
    );
  const birth = async (person, year, month, day) => {
    await select(person + "出生年份", year + "年");
    await select(person + "出生月份", month + "月");
    await select(person + "出生日", day);
  };
  const dialog = page.getByRole("dialog");
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/") || url.hostname.includes("deepseek"))
      errors.push(url.pathname);
  });
  page.setDefaultTimeout(4000);
  await page.clock.setFixedTime(new Date("2026-12-16T04:00:00Z"));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(new URL("/", page.url()).href);
  await button("开始测算").waitFor();
  check((await page.locator("input, select").count()) === 0, "发现原生输入框");
  await click("开始测算");
  await focus("新娘出生年份");
  await birth("新娘", 1995, 5, "12日");
  await click("开始测算");
  await focus("新郎出生年份");
  await birth("新郎", 1995, 3, "8日");
  await click("选月份");
  await click("举办月份");
  await select("年份", "2028年");
  await select("月份", "2月");
  await click("选择 2028 年 2 月");
  await click("选月份");
  await click("一年内");
  await click("选月份");
  check(
    (await button("举办月份").innerText()).includes("2028 / 02"),
    "月份丢失",
  );
  await click("开始测算");
  await matches(".result-heading", "核对 29 天");
  await click("修改条件");
  await click("指定日期");
  await click("开始测算");
  await matches("#form-error", "候选日期");
  await click("添加候选日期");
  await select("年份", "2027年");
  await select("月份", "4月");
  await click("连续区间");
  await click("2027-04-18");
  await click("2027-04-17");
  await click("完成");
  await matches(".settings-heading", "2 项必须满足 · 1 项偏好");
  await click("开始测算");
  await matches(".best-date", "2027年4月17日");
  await matches(".best-date .score-ring", "100");
  const detail = "查看依据 2027年4月17日";
  await click(detail);
  await matches("dialog .breakdown", "实际安排");
  await matches("dialog summary", "未启用规则 · 8 项");
  await click("关闭");
  await click("修改条件");
  for (const group of ["女方行嫁月", "传统择日"]) {
    const summary = page.locator(".rule-group > summary").filter({ hasText: group });
    check((await summary.innerText()).includes("未启用"), group + "默认状态异常");
    await rule(group);
  }
  for (const name of [
    "女方行嫁月", "避开三娘煞", "避开杨公忌", "避开四离日",
    "避开四绝日", "优先不将日", "优先成、开、定、满日",
  ]) {
    const label = name + "要求";
    check((await button(label).innerText()).includes("未启用"), label + "默认状态异常");
    await select(label, "尽量满足");
  }
  await matches(".settings-heading", "2 项必须满足 · 8 项偏好");
  await click("开始测算");
  await matches(".best-date", "2027年4月17日");
  await matches(".best-date .score-ring", "94");
  await matches(".alternative", "已排除");
  await click(detail);
  await matches("dialog .partial", "优先不将日");
  await matches("dialog .breakdown", "83%");
  await page.locator("dialog summary").filter({ hasText: "当日黄历" }).click();
  await matches(".almanac-line", "嫁娶");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await click("按月查看");
  await click("2027-04-18 已排除");
  await matches("dialog .fail", "黄历宜嫁娶");
  await click("关闭");
  await click("收起月历");
  await page.getByRole("checkbox", { name: "对比" }).first().click();
  await page.getByRole("checkbox", { name: "对比" }).last().click();
  await matches("dialog .comparison", "更推荐 2027年4月17日");
  await click("关闭");
  await click("修改条件");
  await page.setViewportSize({ width: 390, height: 844 });
  await rule("家庭避日");
  await select("避开父母生日要求", "必须满足");
  await click("开始测算");
  await matches(".no-best", "父母生日");
  await click(detail);
  await matches("dialog", "待补资料");
  await click("去补充");
  await focus("新娘父亲生日月日");
  await click("新娘父亲生日月日");
  await click("2月");
  await click("29日");
  for (const parent of ["新娘母亲", "新郎父亲", "新郎母亲"])
    await toggle(parent);
  await rule("实际安排");
  await toggle("周六");
  await toggle("周日");
  await click("开始测算");
  await matches("#form-error", "婚礼星期");
  await toggle("周六");
  await click("＋ 添加场地或亲友可用日期");
  await click("编辑安排名称 酒店可用档期");
  await page.getByRole("textbox").fill("婚宴厅");
  await page.keyboard.press("Enter");
  await click("开始测算");
  await matches("dialog", "婚宴厅");
  await click("去补充");
  await focus("添加婚宴厅日期");
  await click("添加婚宴厅日期");
  await click("2027-04-17");
  await click("完成");
  await click("开始测算");
  await matches("dialog", "在可用档期内");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 760 });
    await fits();
  }
  await click("关闭");
  await matches(".best-date", "2027年4月17日");
  await click("修改条件");
  await page.getByRole("group", { name: "新郎历法" }).getByText("农历").click();
  await birth("新郎", 1993, "闰3", "初八");
  await click("半年内");
  await click("自定义");
  await click("结束日期");
  await click("2027-06-01");
  await click("一年内");
  await click("自定义");
  check(
    (await button("结束日期").innerText()).includes("2027 / 06 / 01"),
    "自定义区间丢失",
  );
  await click("开始测算");
  await matches(".result-heading", "核对 167 天");
  await click("修改条件");
  await rule("实际安排");
  await click("移除");
  await click("一年内");
  await click("开始测算");
  await matches(".result-heading", "核对 365 天");
  await page.getByRole("button", { name: /查看更多日期/ }).click();
  check((await page.locator(".alternative").count()) === 18, "加载更多异常");
  await page.getByRole("checkbox", { name: "对比" }).first().click();
  await page.getByRole("link", { name: "规则说明" }).click();
  await click("返回婚期计算");
  await matches(".compare-hint", "再选一天对比");
  check(
    (await page.locator(".alternative").count()) === 18,
    "查看规则后已展开的日期丢失",
  );
  await click("取消");
  await fits();
  check(errors.length === 0, errors.join(", "));
  return "婚期流程通过";
}
