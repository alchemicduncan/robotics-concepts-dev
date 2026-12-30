import { glossaryText } from "@concepts-run/kit";
import { buildLlmsFullTxt } from "@concepts-run/kit/agent";
import { getPosts, getResources } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const body = buildLlmsFullTxt("robotics", SITE_URL, getPosts(), getResources());
  return new Response(body + "\n\n" + glossaryText("robotics") + "\n", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
