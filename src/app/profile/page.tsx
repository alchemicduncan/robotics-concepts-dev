import type { Metadata } from "next";
import { ProfileDashboardClient } from "@/components/ProfileDashboardClient";

export const metadata: Metadata = {
  title: "Learner Profile",
  description:
    "Track your completed modules, resume your last lesson, and manage your Robotics Concepts progress.",
};

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="max-w-3xl space-y-2">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
          Learner Profile
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          Your Robotics Concepts progress
        </h1>
        <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
          Pick up where you left off across all six courses and keep track of
          which modules you&apos;ve finished.
        </p>
      </div>

      <ProfileDashboardClient />
    </div>
  );
}
