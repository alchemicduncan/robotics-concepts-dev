import { buildAgentSiteIndex } from "@concepts-run/kit/agent";
import { getPosts, getResources } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const payload = buildAgentSiteIndex(
    "robotics",
    SITE_URL,
    getPosts(),
    getResources()
  );
  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
