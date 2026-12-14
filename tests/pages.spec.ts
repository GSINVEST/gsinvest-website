import { test, expect } from "@playwright/test";
import { readdirSync } from "node:fs";
import { openStatic, readDist } from "./helpers";

const SITE = "https://gsinvest.com.tw";
const slugs = [
  ...new Set(
    readdirSync("content/pages")
      .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
      .map((f) => f.replace(/(\.en)?\.md$/, "")),
  ),
];
const variants = slugs.flatMap((slug) => [
  { slug, lang: "zh-Hant", path: `/${slug}/`, file: `dist/${slug}/index.html` },
  { slug, lang: "en", path: `/en/${slug}/`, file: `dist/en/${slug}/index.html` },
]);
const ldNodes = async (page) =>
  (await page.locator('script[type="application/ld+json"]').allTextContents()).flatMap((b) => JSON.parse(b)["@graph"]);

test("business, principles, roadmap and team pages exist", () => {
  expect(slugs.sort()).toEqual(["business", "principles", "roadmap", "team"]);
});

// The team page is the public proof a service platform checks: one page, no
// login, showing a member's name, title and the company's legal names together.
for (const [file, lang] of [["dist/team/index.html", "zh-Hant"], ["dist/en/team/index.html", "en"]]) {
  test(`team page ${file} shows name, title and both legal names together`, async ({ browser }) => {
    const { ORGANIZATION } = await import("../build/seo.config.mjs");
    const page = await openStatic(browser, file);
    const person = page.locator(".people .person");
    await expect(person).toHaveCount(1);
    await expect(person.locator(".person-name")).toContainText(lang === "en" ? "Ting-Kai Kuo" : "郭庭愷");
    await expect(person.locator(".person-name")).toContainText(lang === "en" ? "郭庭愷" : "Ting-Kai Kuo");
    await expect(person.locator(".person-org")).toContainText(ORGANIZATION.legalNameEn);
    await expect(person.locator(".person-org")).toContainText(ORGANIZATION.legalNameZh);
    // Prose and summary name the company the same way as the card.
    await expect(page.locator(".prose")).toContainText(lang === "en" ? ORGANIZATION.legalNameEn : ORGANIZATION.legalNameZh);
    const nodes = await ldNodes(page);
    const people = nodes.filter((n) => n["@type"] === "Person");
    expect(people).toHaveLength(1);
    expect(people[0].jobTitle).toBe(await person.locator(".person-title").innerText());
    expect(people[0].worksFor).toEqual({ "@id": `${SITE}/#organization` });
    await expect(page.locator(`header nav a[aria-current="page"]`)).toHaveAttribute("href", lang === "en" ? "/en/team/" : "/team/");
  });
}

for (const v of variants) {
  test.describe(`page ${v.path}`, () => {
    test("is complete without JavaScript, with one h1 and the disclaimer", async ({ browser }) => {
      const page = await openStatic(browser, v.file);
      await expect(page.locator("html")).toHaveAttribute("lang", v.lang);
      await expect(page.locator("h1")).toHaveCount(1);
      expect((await page.locator(".prose").innerText()).length).toBeGreaterThan(300);
      await expect(page.locator(".note")).toContainText(v.lang === "en" ? "not a licensed securities" : "非證券投資顧問事業");
    });

    test("has canonical and a complete hreflang pair", async ({ browser }) => {
      const page = await openStatic(browser, v.file);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", SITE + v.path);
      await expect(page.locator('link[hreflang="zh-Hant"]')).toHaveAttribute("href", `${SITE}/${v.slug}/`);
      await expect(page.locator('link[hreflang="en"]')).toHaveAttribute("href", `${SITE}/en/${v.slug}/`);
      await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute("href", `${SITE}/${v.slug}/`);
      const other = v.lang === "en" ? `/${v.slug}/` : `/en/${v.slug}/`;
      await expect(page.locator(`header a.lang[href="${other}"]`)).toHaveCount(1);
    });

    test("structured data matches the visible page", async ({ browser }) => {
      const page = await openStatic(browser, v.file);
      const nodes = await ldNodes(page);
      const web = nodes.find((n) => n["@type"] === "WebPage" || n["@type"] === "AboutPage");
      expect(web.name).toBe(await page.locator("h1").innerText());
      expect(web.inLanguage).toBe(v.lang);
      expect(nodes.find((n) => n["@type"] === "BreadcrumbList").itemListElement).toHaveLength(2);
      const faq = nodes.find((n) => n["@type"] === "FAQPage");
      if (faq) expect(faq.mainEntity.map((q) => q.name)).toEqual(await page.locator(".faq h3").allInnerTexts());
    });
  });
}

test("sitemap, llms.txt list every page; sitemap pairs the languages", () => {
  const sitemap = readDist("dist/sitemap.xml");
  const llms = readDist("dist/llms.txt");
  for (const v of variants) {
    expect(sitemap).toContain(`<loc>${SITE}${v.path}</loc>`);
    expect(llms).toContain(SITE + v.path);
  }
  const entry = sitemap.split("<url>").find((u) => u.includes(`<loc>${SITE}/business/</loc>`))!;
  expect(entry).toContain(`hreflang="en" href="${SITE}/en/business/"`);
});

test("home sections link to the full pages in the same language", async ({ browser }) => {
  for (const [file, prefix] of [["dist/index.html", "/"], ["dist/en/index.html", "/en/"]]) {
    const page = await openStatic(browser, file);
    await expect(page.locator(`section#services a.more-link[href="${prefix}business/"]`), file).toHaveCount(1);
    await expect(page.locator(`section#philosophy a.more-link[href="${prefix}principles/"]`), file).toHaveCount(1);
    await expect(page.locator(`section#milestones a.more-link[href="${prefix}roadmap/"]`), file).toHaveCount(1);
  }
});

test("the old 'real performance is the only standard' claim is gone everywhere", () => {
  for (const file of ["dist/index.html", "dist/en/index.html", "dist/llms.txt", ...variants.map((v) => v.file)]) {
    const text = readDist(file);
    expect(text, file).not.toContain("唯一標準");
    expect(text, file).not.toContain("only standard of technical strength");
    expect(text, file).not.toContain("real performance is the only proof");
  }
});
