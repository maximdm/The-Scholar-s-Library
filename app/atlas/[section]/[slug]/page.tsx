import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import { loadArticle } from "@/lib/content/loader";
import { approvedMdxComponents } from "@/components/mdx/ApprovedComponents";
import { ArticleLayout } from "@/components/atlas/ArticleLayout";
import { SITE_TITLE } from "@/lib/site-url";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string; slug: string }>;
}): Promise<Metadata> {
  const { section, slug } = await params;
  const article = loadArticle(section, slug);
  if (!article) return {};
  const path = `/atlas/${section}/${slug}`;
  return {
    title: article.frontmatter.title,
    description: article.frontmatter.summary,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      siteName: SITE_TITLE,
      title: article.frontmatter.title,
      description: article.frontmatter.summary,
      url: path,
      images: [{ url: "/images/atlas-book.jpg", alt: "An open atlas on a scholar's desk" }],
    },
    twitter: {
      card: "summary_large_image",
      title: article.frontmatter.title,
      description: article.frontmatter.summary,
      images: ["/images/atlas-book.jpg"],
    },
  };
}

/** One generic article route for thinkers, ideas, schools and works. */
export default async function ArticlePage({
  params,
}: {
  params: Promise<{ section: string; slug: string }>;
}) {
  const { section, slug } = await params;
  const article = loadArticle(section, slug);
  if (!article) notFound();

  const { content } = await compileMDX({
    source: article.content,
    components: approvedMdxComponents,
  });

  return (
    <ArticleLayout
      frontmatter={article.frontmatter}
      unlockedBy={article.frontmatter.deepUnlockedBy}
    >
      {content}
    </ArticleLayout>
  );
}
