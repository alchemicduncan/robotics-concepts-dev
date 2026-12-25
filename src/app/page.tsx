import Link from "next/link";
import { SiteHomeView } from "@concepts-run/kit/ui";
import { getArticles, getReferences, getSubjects } from "@/lib/content";

export default function HomePage() {
  const articles = getArticles();
  const subjects = getSubjects();
  const refs = getReferences();
  const referenceCount = refs.categories.reduce(
    (sum, cat) => sum + cat.items.length,
    0
  );

  return (
    <SiteHomeView
      site="robotics"
      articles={articles}
      subjects={subjects}
      referenceCount={referenceCount}
      LinkComponent={Link}
    />
  );
}
