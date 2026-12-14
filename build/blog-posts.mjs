// Reads blog posts from content/blog/*.md. The frontmatter format is the YAML
// subset defined by the private drafts repo (docs/frontmatter.md there); this
// parser mirrors its tools/frontmatter.py so both sides read files the same way.
// No dependencies: build/indexnow.mjs imports this without running npm ci.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const BLOG_DIR = path.join(ROOT, "content", "blog");
export const BLOG_PATH = "/blog/";

const FM = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/;
const KEY = /^([A-Za-z_][A-Za-z0-9_]*):(?:[ \t]+(.*))?$/;
const REQUIRED = ["title", "slug", "lang", "date", "summary", "tldr"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const scalar = (raw) => {
  const v = raw.trim();
  return v.length >= 2 && v[0] === v[v.length - 1] && (v[0] === '"' || v[0] === "'") ? v.slice(1, -1) : v;
};

export function parseFrontmatter(head, file) {
  const data = {};
  let key = null;
  head.split(/\r?\n/).forEach((line, idx) => {
    const where = `${file}: frontmatter line ${idx + 2}`;
    if (!line.trim() || line.trimStart().startsWith("#")) return;
    if (!line.startsWith(" ")) {
      const m = line.trimEnd().match(KEY);
      if (!m) throw new Error(`${where}: cannot parse "${line.trim()}"`);
      key = m[1];
      if (key in data) throw new Error(`${where}: duplicate field ${key}`);
      data[key] = m[2] !== undefined && m[2].trim() ? scalar(m[2]) : [];
      return;
    }
    if (key === null || !Array.isArray(data[key])) throw new Error(`${where}: indented line without a list field`);
    const stripped = line.trim();
    const indent = line.length - line.trimStart().length;
    const list = data[key];
    if (stripped.startsWith("- ") || stripped === "-") {
      const item = stripped.startsWith("- ") ? stripped.slice(2) : "";
      const m = item.match(KEY);
      list.push(m && m[2] !== undefined ? { [m[1]]: scalar(m[2]) } : scalar(item));
    } else if (indent >= 4 && list.length && typeof list[list.length - 1] === "object") {
      const m = stripped.match(KEY);
      if (!m || m[2] === undefined) throw new Error(`${where}: cannot parse "${stripped}"`);
      list[list.length - 1][m[1]] = scalar(m[2]);
    } else {
      throw new Error(`${where}: bad indentation "${stripped}"`);
    }
  });
  return data;
}

function validate(data, file, suffix = ".md") {
  const missing = REQUIRED.filter((k) => !data[k] || (Array.isArray(data[k]) && !data[k].length));
  if (missing.length) throw new Error(`${file}: missing required field(s): ${missing.join(", ")}`);
  if (`${data.slug}${suffix}` !== file) throw new Error(`${file}: slug "${data.slug}" must match the file name`);
  if (!/^[a-z0-9-]+$/.test(data.slug)) throw new Error(`${file}: slug must be lowercase letters, digits and "-"`);
  for (const k of ["date", "updated"]) {
    if (data[k] && !DATE.test(data[k])) throw new Error(`${file}: ${k} must be YYYY-MM-DD`);
  }
  const strings = (k) => Array.isArray(data[k]) && data[k].every((v) => typeof v === "string" && v);
  const pairs = (k, keys) => Array.isArray(data[k]) && data[k].every((v) => typeof v === "object" && keys.every((x) => v[x]));
  if (!strings("tldr")) throw new Error(`${file}: tldr must be a list of non-empty strings`);
  for (const k of ["tags", "keywords"]) if (k in data && !strings(k)) throw new Error(`${file}: ${k} must be a list of strings`);
  if ("faq" in data && !pairs("faq", ["q", "a"])) throw new Error(`${file}: each faq item needs q and a`);
  if ("references" in data && !pairs("references", ["title", "url"])) throw new Error(`${file}: each reference needs title and url`);
  for (const r of data.references || []) {
    if (!/^https?:\/\//.test(r.url)) throw new Error(`${file}: reference url must start with http(s)://: ${r.url}`);
  }
  if ("people" in data && !pairs("people", ["name", "title"])) throw new Error(`${file}: each people item needs name and title`);
  for (const k of ["status", "approved_tech", "approved_manager", "notes"]) {
    if (k in data) throw new Error(`${file}: drafts-only field "${k}" must not be published (use tools/publish.py)`);
  }
}

// Published posts, newest first. Only zh-Hant posts get pages for now (no
// English posts exist yet); *.en.md files are rejected so nothing is silently dropped.
export async function loadPosts(dir = BLOG_DIR) {
  let files;
  try {
    files = (await readdir(dir)).filter((f) => f.endsWith(".md") && !f.startsWith("_"));
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
  const posts = [];
  for (const file of files.sort()) {
    if (file.endsWith(".en.md")) throw new Error(`${file}: English posts are not supported yet`);
    const text = await readFile(path.join(dir, file), "utf8");
    const m = text.match(FM);
    if (!m) throw new Error(`${file}: missing --- frontmatter ---`);
    const data = parseFrontmatter(m[1], file);
    validate(data, file);
    posts.push({ ...data, body: m[2], urlPath: `${BLOG_PATH}${data.slug}/`, lastmod: data.updated || data.date });
  }
  return posts.sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1));
}

// Content pages (content/pages/<slug>.md and <slug>.en.md), served at /<slug>/
// and /en/<slug>/. Every page must exist in both languages so hreflang pairs
// are always complete.
export const PAGES_DIR = path.join(ROOT, "content", "pages");
export const pagePath = (slug, lang) => (lang === "en" ? `/en/${slug}/` : `/${slug}/`);

export async function loadPages(dir = PAGES_DIR) {
  let files;
  try {
    files = (await readdir(dir)).filter((f) => f.endsWith(".md") && !f.startsWith("_"));
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
  const pages = [];
  for (const file of files.sort()) {
    const en = file.endsWith(".en.md");
    const text = await readFile(path.join(dir, file), "utf8");
    const m = text.match(FM);
    if (!m) throw new Error(`${file}: missing --- frontmatter ---`);
    const data = parseFrontmatter(m[1], file);
    validate(data, file, en ? ".en.md" : ".md");
    const lang = en ? "en" : "zh-Hant";
    if (data.lang !== lang) throw new Error(`${file}: lang must be ${lang}`);
    if (en && data.translation_of !== data.slug) throw new Error(`${file}: translation_of must be "${data.slug}"`);
    pages.push({ ...data, body: m[2], urlPath: pagePath(data.slug, lang), lastmod: data.updated || data.date });
  }
  for (const p of pages) {
    const other = p.lang === "en" ? "zh-Hant" : "en";
    if (!pages.some((q) => q.slug === p.slug && q.lang === other)) {
      throw new Error(`${p.slug}: missing the ${other} version (content/pages/${p.slug}${other === "en" ? ".en" : ""}.md)`);
    }
  }
  // Chinese first within each slug, so listings read zh then en.
  return pages.sort((a, b) => a.slug.localeCompare(b.slug) || (a.lang === "en") - (b.lang === "en"));
}
