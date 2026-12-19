import { describe, expect, it } from "vitest";
import { compileMDX } from "next-mdx-remote/rsc";
import { loadAllArticles } from "@/lib/content/loader";
import { approvedMdxComponents } from "@/components/mdx/ApprovedComponents";

/** ADR-0007: every shipped article must compile against the approved component set. */
describe("MDX articles", () => {
  it("all compile with the approved components", async () => {
    for (const article of loadAllArticles()) {
      const { content } = await compileMDX({
        source: article.content,
        components: approvedMdxComponents,
      });
      expect(content, article.frontmatter.slug).toBeTruthy();
    }
  }, 60_000);
});
