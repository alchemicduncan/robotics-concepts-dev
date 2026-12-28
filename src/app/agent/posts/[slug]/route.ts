import { buildAgentPostMarkdown } from "@concepts-run/kit/agent";
import { getPost, getPosts } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function generateStaticParams() {
  const posts = getPosts();
  if (posts.length === 0) {
    return [{ slug: "_empty.md" }];
  }
  return posts.map((post) => ({ slug: `${post.slug}.md` }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug: rawSlug } = await params;
  const slug = rawSlug.replace(/\.md$/i, "");
  if (slug === "_empty") {
    return new Response("# No articles published yet\n", {
      headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
  }

  const post = getPost(slug);
  if (!post) {
    return new Response("Not Found", { status: 404 });
  }

  const body = buildAgentPostMarkdown("robotics", SITE_URL, post);
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
