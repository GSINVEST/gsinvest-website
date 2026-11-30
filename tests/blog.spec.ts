import { test, expect } from "@playwright/test";
import { readdirSync } from "node:fs";
import { openStatic, readDist } from "./helpers";

const SITE = "https://gsinvest.com.tw";
const slugs = readdirSync("content/blog")
  .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
  .map((f) => f.replace(/\.md$/, ""));
const ldNodes = async (page) =>
  (await page.locator('script[type="application/ld+json"]').allTextContents()).flatMap((b) => JSON.parse(b)["@graph"]);

test("every published post has a page and is listed on the index", async ({ browser }) => {
  expect(slugs.length).toBeGreaterThan(0);
  const page = await openStatic(browser, "dist/blog/index.html");
  await expect(page.locator("h1")).toHaveCount(1);
  for (const slug of slugs) {
    await expect(page.locator(`a[href="/blog/${slug}/"]`)).toHaveCount(1);
  }
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE}/blog/`);
  const types = (await ldNodes(page)).map((n) => n["@type"]);
  expect(types).toEqual(expect.arrayContaining(["Blog", "BreadcrumbList"]));
});

for (const slug of slugs) {
  test.describe(`post ${slug}`, () => {
    const file = `dist/blog/${slug}/index.html`;

    test("is complete without JavaScript and has one h1", async ({ browser }) => {
      const page = await openStatic(browser, file);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator(".tldr li").first()).toBeVisible();
      expect((await page.locator(".prose").innerText()).length).toBeGreaterThan(500);
      await expect(page.locator(".note")).toContainText("不構成任何投資建議");
    });

    test("has canonical, description from summary and article Open Graph tags", async ({ browser }) => {
      const page = await openStatic(browser, file);
      const url = `${SITE}/blog/${slug}/`;
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", url);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", url);
      await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
      const desc = await page.locator('meta[name="description"]').getAttribute("content");
      await expect(page.locator(".lead")).toHaveText(desc!);
      await expect(page.locator('link[rel="alternate"][type="application/atom+xml"]')).toHaveCount(1);
    });

    test("structured data matches the visible page", async ({ browser }) => {
      const page = await openStatic(browser, file);
      const nodes = await ldNodes(page);
      const post = nodes.find((n) => n["@type"] === "BlogPosting");
      expect(post.headline).toBe(await page.locator("h1").innerText());
      expect(post.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}T00:00:00\+08:00$/);
      expect(post.dateModified).toMatch(/\+08:00$/);
      expect(post.author["@type"]).toBe("Organization");
      expect(nodes.find((n) => n["@type"] === "BreadcrumbList").itemListElement).toHaveLength(3);
      const faq = nodes.find((n) => n["@type"] === "FAQPage");
      if (faq) {
        const visible = await page.locator(".faq h3").allInnerTexts();
        expect(faq.mainEntity.map((q) => q.name)).toEqual(visible);
      }
    });

    test("does not leak drafts-only fields", () => {
      const html = readDist(file);
      for (const field of ["approved_tech", "approved_manager", "status:", "notes:"]) {
        expect(html, field).not.toContain(field);
      }
    });
  });
}

test("feed, sitemap and llms.txt list every post", () => {
  const feed = readDist("dist/blog/feed.xml");
  const sitemap = readDist("dist/sitemap.xml");
  const llms = readDist("dist/llms.txt");
  expect(sitemap).toContain(`<loc>${SITE}/blog/</loc>`);
  for (const slug of slugs) {
    const url = `${SITE}/blog/${slug}/`;
    expect(feed).toContain(`<id>${url}</id>`);
    expect(sitemap).toContain(`<loc>${url}</loc>`);
    expect(llms).toContain(url);
  }
});

test("home navigation links to the blog on desktop and in the mobile menu", async ({ browser }) => {
  for (const file of ["dist/index.html", "dist/en/index.html"]) {
    const page = await openStatic(browser, file);
    await expect(page.locator('.nav-links a[href="/blog/"]'), file).toHaveCount(1);
    await expect(page.locator('#mobile-menu a[href="/blog/"]'), file).toHaveCount(1);
  }
});
