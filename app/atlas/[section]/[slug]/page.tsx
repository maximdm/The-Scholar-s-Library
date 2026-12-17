import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import { loadArticle } from "@/lib/content/loader";
import { approvedMdxComponents } from "@/components/mdx/ApprovedComponents";
import { ArticleLayout } from "@/components/atlas/ArticleLayout";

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
