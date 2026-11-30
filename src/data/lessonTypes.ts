export interface LessonCodeSnippet {
  language: "python" | "typescript" | "xml";
  caption: string;
  code: string;
}

export interface LessonSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  codeSnippet?: LessonCodeSnippet;
}

export interface MathSymbolEntry {
  symbol: string;
  meaning: string;
}

export interface MathTakeaway {
  title: string;
  formula: string;
  explanation: string;
  symbolTable?: MathSymbolEntry[];
}

export interface QuickCheckQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonContent {
  moduleId: string;
  readTime: string;
  intro: string;
  sectionsBeforeSandbox: LessonSection[];
  sandboxPrompt: string;
  sectionsAfterSandbox: LessonSection[];
  mathTakeaway?: MathTakeaway;
  checkYourIntuition: QuickCheckQuestion;
  modernRoboticsNote: string;
}
