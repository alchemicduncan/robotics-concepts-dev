import Link from "next/link";
import { SiteHomeView } from "@concepts-run/kit/ui";
import { getPosts, getReferences, getSubjects } from "@/lib/content";

export default function HomePage() {
  const posts = getPosts();
  const subjects = getSubjects();
  const refs = getReferences();
  const referenceCount = refs.categories.reduce(
    (sum, cat) => sum + cat.items.length,
    0
  );

  return (
    <SiteHomeView
      site="robotics"
      posts={posts}
      subjects={subjects}
      referenceCount={referenceCount}
      LinkComponent={Link}
    />
  );
}
