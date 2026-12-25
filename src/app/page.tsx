import Link from "next/link";
import { SiteHomeView } from "@concepts-run/kit/ui";
import { getPosts, getResources, getSubjects } from "@/lib/content";

export default function HomePage() {
  const posts = getPosts();
  const subjects = getSubjects();
  const refs = getResources();
  const resourceCount = refs.categories.reduce(
    (sum, cat) => sum + cat.items.length,
    0
  );

  return (
    <SiteHomeView
      site="robotics"
      posts={posts}
      subjects={subjects}
      resourceCount={resourceCount}
      LinkComponent={Link}
    />
  );
}
