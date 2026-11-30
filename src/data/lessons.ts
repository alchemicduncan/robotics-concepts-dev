export type {
  LessonCodeSnippet,
  LessonContent,
  LessonSection,
  MathSymbolEntry,
  MathTakeaway,
  QuickCheckQuestion,
} from "./lessonTypes";

import type { LessonContent } from "./lessonTypes";
import { COURSE_1_LESSONS } from "./course1Lessons";
import { COURSE_2_LESSONS } from "./course2Lessons";
import { COURSE_3_LESSONS } from "./course3Lessons";
import { COURSE_4_LESSONS } from "./course4Lessons";
import { COURSE_5_LESSONS } from "./course5Lessons";
import { COURSE_6_LESSONS } from "./course6Lessons";

export const ALL_LESSONS: Record<string, LessonContent> = {
  ...COURSE_1_LESSONS,
  ...COURSE_2_LESSONS,
  ...COURSE_3_LESSONS,
  ...COURSE_4_LESSONS,
  ...COURSE_5_LESSONS,
  ...COURSE_6_LESSONS,
};

export function getLessonByModuleId(
  moduleId: string
): LessonContent | undefined {
  return ALL_LESSONS[moduleId];
}
