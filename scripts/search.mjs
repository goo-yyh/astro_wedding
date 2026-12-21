import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

const site = new URL("https://www.weddingsavior.com/");
const live = process.argv.includes("--live");
const submit = process.argv.includes("--submit");
const verifyPublisher = live || process.env.VERCEL_ENV === "production";
const publisher = "pub-3170956588756972";
assert(!submit || live, "IndexNow requires --live");

async function get(path) {
  if (!live)
    return readFile(
      "dist" + path + (path.endsWith("/") ? "index.html" : ""),
      "utf8",
    );
  const response = await fetch(new URL(path, site), {
    redirect: "manual",
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(response.status, 200, path + " HTTP " + response.status);
  assert(!/noindex/i.test(response.headers.get("x-robots-tag") || ""), path);
  return response.text();
}

const [robots, xml] = await Promise.all([
  get("/robots.txt"),
  get("/sitemap.xml"),
]);
assert(robots.includes("Sitemap: " + site.href + "sitemap.xml"));
const urlList = Array.from(
  xml.matchAll(/<loc>([^<]+)<\/loc>/g),
  (match) => match[1],
);
assert.equal(new Set(urlList).size, urlList.length);
assert(urlList.includes(site.href));
const files = await readdir("public");
const keys = files.filter((file) => /^[a-f0-9]{32}\.txt$/.test(file));
assert.equal(keys.length, 1);
const key = keys[0].slice(0, -4);
const keyLocation = new URL(keys[0], site);
assert.equal((await get(keyLocation.pathname)).trim(), key);
if (verifyPublisher) {
  assert.equal(
    await get("/ads.txt"),
    `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`,
  );
} else {
  await assert.rejects(get("/ads.txt"), { code: "ENOENT" });
}

const titles = await Promise.all(
  urlList.map(async (url) => {
    const { pathname } = new URL(url);
    assert.equal(url, site.origin + pathname);
    const html = await get(pathname);
    const head = html.split("</head>", 1)[0];
    assert.deepEqual(
      head.match(/<meta name="google-adsense-account"[^>]*>/g) ?? [],
      verifyPublisher
        ? [`<meta name="google-adsense-account" content="ca-${publisher}">`]
        : [],
      url,
    );
    assert.doesNotMatch(html, /adsbygoogle|pagead2\.googlesyndication\.com/, url);
    assert(html.includes('href="/privacy/"'), url);
    if (pathname === "/privacy/") {
      assert(html.includes("Google AdSense"));
      assert(html.includes("https://myadcenter.google.com/"));
      assert(html.includes("https://optout.aboutads.info/"));
    }
    assert(html.includes('<link rel="canonical" href="' + url + '">'), url);
    assert(
      html.includes('<meta property="og:url" content="' + url + '">'),
      url,
    );
    assert(!/<meta[^>]+noindex/i.test(html), url);
    assert.match(html, /<meta name="description" content="[^"]+">/);
    assert.equal(html.match(/<h1[ >]/g)?.length, 1, url);
    const data = html.match(
      /<script type="application\/ld\+json">([^<]+)<\/script>/,
    );
    assert(
      data &&
        JSON.parse(data[1])["@graph"].some(
          (item) => item["@type"] === "WebPage" && item.url === url,
        ),
      url,
    );
    if (pathname === "/") {
      assert.match(html, /<form[^>]+婚期测算/);
      for (const name of ["google-site-verification", "msvalidate.01"]) {
        assert(html.includes('name="' + name + '"'), name);
      }
    }
    console.log("OK", url);
    return html.match(/<title>([^<]+)<\/title>/)?.[1];
  }),
);
assert(titles.every(Boolean) && new Set(titles).size === urlList.length);

if (submit) {
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: site.host,
      key,
      keyLocation: keyLocation.href,
      urlList,
    }),
    signal: AbortSignal.timeout(30000),
  });
  console.log(
    "IndexNow",
    res.status,
    urlList.length,
    "URLs",
    (await res.text()).slice(0, 300),
  );
  assert([200, 202].includes(res.status), "IndexNow submission failed");
}
