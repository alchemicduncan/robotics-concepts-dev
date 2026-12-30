import { getGlossary } from "@concepts-run/kit";
import { GlossaryView } from "@concepts-run/kit/ui";

export const metadata = {
  title: "Glossary",
  description: "From wheel encoders to policy gradients, look up the terms in our robotics tutorials.",
};

export default function GlossaryPage() {
  return (
    <GlossaryView
      entries={getGlossary("robotics")}
      description={metadata.description}
    />
  );
}
