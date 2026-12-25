import type { Metadata } from "next";
import { ReferencesView } from "@concepts-run/kit/ui";
import { getReferences } from "@/lib/content";

export const metadata: Metadata = {
  title: "References",
  description: "Curated external courses, visual guides, books, papers, and tools.",
};

export default function ReferencesPage() {
  return <ReferencesView data={getReferences()} />;
}
