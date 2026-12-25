import type { Metadata } from "next";
import { ResourcesView } from "@concepts-run/kit/ui";
import { getResources } from "@/lib/content";

export const metadata: Metadata = {
  title: "Resources",
  description: "Curated external courses, visual guides, books, papers, and tools.",
};

export default function ResourcesPage() {
  return <ResourcesView data={getResources()} />;
}
