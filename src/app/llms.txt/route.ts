import { buildLlmsTxt } from "@concepts-run/kit/agent";
import { getPosts, getResources } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const body = buildLlmsTxt("robotics", SITE_URL, getPosts(), getResources());
  return new Response(body + `\n## Reference\n\n- [Glossary](${SITE_URL}/glossary/)\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
