# 婚期计算

Astro 构建静态页面，Preact 在浏览器中按北京时间初始化日期。公农历换算、规则核对、排序与两日对比均在本地完成。运行测算无需服务端接口、数据库或 API 密钥。

## 本地开发

使用 Node.js 22.12 或更高版本，在项目根目录执行以下命令。

```sh
npm ci
npm run dev
```

## 检查与预览

```sh
npm run check
npm test
npm run build
npm run preview
```

将 `dist/` 作为静态目录发布即可。Vercel 项目采用 Astro 预设，构建命令为 `npm run build`。Vercel Web Analytics 统计页面访问量，表单数据和测算结果仅在浏览器中处理。

## 回归验证

在本地预览运行时，用独立的 Playwright 会话验证表单校验、五种婚期范围、缺失资料补填、日期对比和移动端布局。脚本固定浏览器日期为 2026 年 12 月 16 日，使用测试生日，不需要真实资料。端口按预览服务输出调整。

```sh
npx --yes --package @playwright/cli playwright-cli -s=wedding-test open http://localhost:4321/ --browser=chrome
npx --yes --package @playwright/cli playwright-cli -s=wedding-test run-code --filename=scripts/verify-flow.js
npx --yes --package @playwright/cli playwright-cli -s=wedding-test close
```

运行 `node --experimental-strip-types scripts/verify-hko.mjs` 可用香港天文台历表核对 2023 至 2029 年的公农历换算、星期、四离和四绝。默认联网下载历表，也可以用 `HKO_TABLE_DIR` 指向存有 `2022.txt` 至 `2029.txt` 的本地目录。

## 搜索与收录

生产主域名为 https://www.weddingsavior.com/ 。首页静态输出表单，浏览器接管后按北京时间显示实时黄历及默认日期。规则页与 2027、2028、2029 年周末表均可直接阅读。扩展年份时只需更新 `src/wedding/years.ts` 的 `weddingYears`，构建时会同步输出年度页面、导航和站点地图。新增公开页时同步更新 `src/pages/sitemap.xml.ts`，不收录用户输入或结果。

`npm run build && npm run check:seo` 检查静态 HTML、规范网址、结构化数据、站点地图和验证文件。发布后用 `npm run check:seo -- --live` 检查线上页面。首次发布或所有页面变更后可用 `npm run indexnow` 校验并通知 IndexNow。该命令会提交站点地图内所有页面，请勿对未变更的页面反复提交。首页的两项站长验证标签和 public 下的 IndexNow 验证文件须长期保留。

## Google AdSense 站点验证

`weddingsavior.com` 在 Vercel Production 构建时生成 `/ads.txt`，并在公开页面的初始 HTML 中加入 `google-adsense-account`。发布商 ID 见 `src/data/adsense.ts`。两项信息仅用于站点验证。本站不加载广告脚本，审核通过后也不会自动开启广告。投放前需另行核对用户同意管理和[隐私政策](https://www.weddingsavior.com/privacy/)。

本地普通构建和 Vercel Preview 不输出上述验证信息。运行 `npm run build && npm run check:seo` 检查普通构建。要模拟生产环境，请执行以下命令。

```sh
VERCEL=1 VERCEL_ENV=production npm run build
VERCEL_ENV=production npm run check:seo
```

上线后运行 `npm run check:seo -- --live`，同时确认裸域的 `https://weddingsavior.com/ads.txt` 可以访问，并在 AdSense 网站列表分别核对审批状态和 Ads.txt 授权状态。
