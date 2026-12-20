import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { FrontmatterSchema } from "./schema";
import type { Frontmatter } from "./types";

const ROOT = path.join(process.cwd(), "content", "thoughts");

/** Section directory → expected frontmatter kind (ADR-0007). */
export const SECTIONS = {
  thinkers: "thinker",
  ideas: "idea",
  schools: "school",
  works: "work",
} as const;

export type Section = keyof typeof SECTIONS;

export interface LoadedArticle {
  section: Section;
  slug: string;
  frontmatter: Frontmatter;
  content: string;
}

function parseArticle(section: Section, slug: string, file: string): LoadedArticle | null {
  const source = fs.readFileSync(file, "utf8");
  const { data, content } = matter(source);
  const frontmatter = FrontmatterSchema.parse({ ...data, slug });
  if (frontmatter.kind !== SECTIONS[section]) {
    throw new Error(`Article ${file} declares kind "${frontmatter.kind}" but lives in ${section}`);
  }
  return { section, slug, frontmatter, content };
}

/** Server-side MDX loader with Zod-validated frontmatter (ADR-0007). */
export function loadArticle(section: string, slug: string): LoadedArticle | null {
  if (!(section in SECTIONS)) return null;
  const dir = path.join(ROOT, section);
  const file = path.join(dir, `${slug}.mdx`);
  if (!fs.existsSync(file)) return null;
  return parseArticle(section as Section, slug, file);
}

export function loadAllArticles(): LoadedArticle[] {
  const articles: LoadedArticle[] = [];
  for (const section of Object.keys(SECTIONS) as Section[]) {
    const dir = path.join(ROOT, section);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".mdx"))) {
      const article = parseArticle(section, file.replace(/\.mdx$/, ""), path.join(dir, file));
      if (article) articles.push(article);
    }
  }
  return articles;
}

/** Resolve a bare slug (unlock lists mix thinkers, ideas, schools and works) to its article. */
export function findArticleBySlug(slug: string): LoadedArticle | null {
  for (const section of Object.keys(SECTIONS) as Section[]) {
    const article = loadArticle(section, slug);
    if (article) return article;
  }
  return null;
}

export function sectionHref(article: LoadedArticle): string {
  return `/atlas/${article.section}/${article.slug}`;
}
