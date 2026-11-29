"use client";

import { useProgress } from "./ProgressProvider";

export function CourseProgressBar({
  courseSlug,
  courseTitle,
  compact = false,
}: {
  courseSlug: string;
  courseTitle: string;
  compact?: boolean;
}) {
  const { hydrated, getCourseProgress } = useProgress();
  const { completed, total } = getCourseProgress(courseSlug);
  const displayCompleted = hydrated ? completed : 0;

  return (
    <div className={compact ? "space-y-1.5" : "space-y-2"}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[var(--ink-secondary)]">
          Course progress
        </span>
        <span className="font-mono text-[var(--ink-primary)]">
          {displayCompleted} of {total} modules complete
        </span>
      </div>
      <progress
        className="rc-progress block h-2 w-full"
        max={Math.max(total, 1)}
        value={displayCompleted}
        aria-label={`${courseTitle} progress: ${displayCompleted} of ${total} modules complete`}
      />
    </div>
  );
}
