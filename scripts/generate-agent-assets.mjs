import fs from "node:fs";
import path from "node:path";
import { COURSES, getSandboxById } from "../src/data/curriculum.ts";
import { COURSE_1_LESSONS } from "../src/data/course1Lessons.ts";
import { COURSE_2_LESSONS } from "../src/data/course2Lessons.ts";
import { COURSE_3_LESSONS } from "../src/data/course3Lessons.ts";
import { COURSE_4_LESSONS } from "../src/data/course4Lessons.ts";
import { COURSE_5_LESSONS } from "../src/data/course5Lessons.ts";
import { COURSE_6_LESSONS } from "../src/data/course6Lessons.ts";

const ALL_LESSONS = {
  ...COURSE_1_LESSONS,
  ...COURSE_2_LESSONS,
  ...COURSE_3_LESSONS,
  ...COURSE_4_LESSONS,
  ...COURSE_5_LESSONS,
  ...COURSE_6_LESSONS,
};

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "public");
const GITHUB_REPO =
  process.env.NEXT_PUBLIC_GITHUB_REPO ?? "alchemicduncan/robotics-concepts-dev";
const GITHUB_BRANCH = process.env.NEXT_PUBLIC_GITHUB_BRANCH ?? "main";
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://roboticsconcepts.dev"
).replace(/\/+$/, "");

function writeText(relPublicPath, content) {
  const abs = path.join(PUBLIC_DIR, relPublicPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content.trimEnd() + "\n", "utf8");
}

function fullUrl(routePath) {
  const normalized = routePath.startsWith("/") ? routePath : `/${routePath}`;
  return `${SITE_URL}${normalized}`;
}

function buildHomeMarkdown() {
  const rows = COURSES.map(
    (c) =>
      `| Course ${c.number} | [${c.title}](${fullUrl(`/courses/${c.slug}.md`)}) | ${c.modules.length} modules | ${c.sandboxes.map((s) => s.shortTitle).join(", ")} |`
  ).join("\n");

  return `# Robotics Concepts

> Build robotics intuition visually, before the dense equations — pairing core geometric and physical principles with interactive browser sandboxes and companion marimo/Colab Python notebooks.

- Canonical Site: ${SITE_URL}/
- Full Curriculum (Markdown): ${fullUrl("/courses.md")}
- Sitemap: ${fullUrl("/sitemap.xml")}

## Courses

| Course | Title (Markdown) | Modules | Interactive Sandboxes |
| :--- | :--- | :--- | :--- |
${rows}
`;
}

function buildCurriculumMarkdown() {
  const blocks = COURSES.map((c) => {
    const mods = c.modules
      .map(
        (m) =>
          `- **${c.number}.${m.number} [${m.title}](${fullUrl(`/courses/${c.slug}/${m.slug}.md`)})**: ${m.summary}`
      )
      .join("\n");
    return `## Course ${c.number}: [${c.title}](${fullUrl(`/courses/${c.slug}.md`)})

**Core Focus:** ${c.coreFocus}

**Why It Matters Today:** ${c.whyItMatters}

### Modules
${mods}`;
  }).join("\n\n");

  return `# Robotics Concepts — Full Curriculum

${blocks}
`;
}

function buildCourseMarkdown(course) {
  const mods = course.modules
    .map((m) => {
      const nb = m.companionNotebook
        ? ` | [Python notebook (.py)](${fullUrl(`/downloads/${m.companionNotebook.pyPath}`)})`
        : "";
      return `- **Module ${course.number}.${m.number}: [${m.title}](${fullUrl(`/courses/${course.slug}/${m.slug}.md`)})**${nb}\n  ${m.summary}`;
    })
    .join("\n");

  const sandboxes = course.sandboxes
    .map((s) => `- **${s.title}** (${s.runtime}): ${s.description}`)
    .join("\n");

  return `# Course ${course.number}: ${course.title}

- HTML Page: ${fullUrl(`/courses/${course.slug}/`)}
- Estimated Time: ${course.estimatedHours}

## Core Focus
${course.coreFocus}

## Why It Matters Today
${course.whyItMatters}

## Modules
${mods}

## Interactive Sandboxes
${sandboxes}
`;
}

function buildModuleMarkdown(course, mod) {
  const lesson = ALL_LESSONS[mod.id];
  const sandbox = mod.linkedSandboxId
    ? getSandboxById(mod.linkedSandboxId)
    : undefined;

  const lines = [
    `# Module ${course.number}.${mod.number}: ${mod.title}`,
    "",
    `- Course: [Course ${course.number}: ${course.title}](${fullUrl(`/courses/${course.slug}.md`)})`,
    `- HTML Page: ${fullUrl(`/courses/${course.slug}/${mod.slug}/`)}`,
    `- Key Concepts: ${mod.keyConcepts.join(", ")}`,
    "",
  ];

  if (lesson) {
    lines.push(lesson.intro, "");

    for (const sec of lesson.sectionsBeforeSandbox) {
      lines.push(`## ${sec.heading}`, "");
      for (const p of sec.paragraphs) lines.push(p, "");
      if (sec.bullets?.length) {
        for (const b of sec.bullets) lines.push(`- ${b}`);
        lines.push("");
      }
      if (sec.codeSnippet) {
        lines.push(
          `**${sec.codeSnippet.caption}**`,
          "",
          `\`\`\`${sec.codeSnippet.language}`,
          sec.codeSnippet.code,
          "```",
          ""
        );
      }
    }

    if (sandbox) {
      lines.push(
        `## Interactive Sandbox: ${sandbox.title}`,
        "",
        lesson.sandboxPrompt,
        ""
      );
    } else {
      lines.push(`## Hands-On Lab`, "", lesson.sandboxPrompt, "");
    }

    for (const sec of lesson.sectionsAfterSandbox) {
      lines.push(`## ${sec.heading}`, "");
      for (const p of sec.paragraphs) lines.push(p, "");
      if (sec.bullets?.length) {
        for (const b of sec.bullets) lines.push(`- ${b}`);
        lines.push("");
      }
      if (sec.codeSnippet) {
        lines.push(
          `**${sec.codeSnippet.caption}**`,
          "",
          `\`\`\`${sec.codeSnippet.language}`,
          sec.codeSnippet.code,
          "```",
          ""
        );
      }
    }

    if (lesson.mathTakeaway) {
      lines.push(
        `## ${lesson.mathTakeaway.title}`,
        "",
        "```text",
        lesson.mathTakeaway.formula,
        "```",
        "",
        lesson.mathTakeaway.explanation,
        ""
      );
      if (lesson.mathTakeaway.symbolTable?.length) {
        lines.push("### Symbol Decoder", "");
        for (const entry of lesson.mathTakeaway.symbolTable) {
          lines.push(`- \`${entry.symbol}\`: ${entry.meaning}`);
        }
        lines.push("");
      }
    }

    const q = lesson.checkYourIntuition;
    lines.push(
      "## Check Your Intuition",
      "",
      `**Question:** ${q.question}`,
      ""
    );
    q.options.forEach((opt, idx) => {
      const marker = idx === q.correctIndex ? "✓" : " ";
      lines.push(`- [${marker}] ${opt}`);
    });
    lines.push("", `**Explanation:** ${q.explanation}`, "");

    lines.push(
      "## Where You'll See This in Modern Robotics",
      "",
      lesson.modernRoboticsNote,
      ""
    );
  } else {
    lines.push(mod.summary, "");
  }

  if (mod.companionNotebook) {
    const nb = mod.companionNotebook;
    const molabWasm = `https://molab.marimo.io/github/${GITHUB_REPO}/blob/${GITHUB_BRANCH}/${nb.pyPath}/wasm`;
    const colab = `https://colab.research.google.com/github/${GITHUB_REPO}/blob/${GITHUB_BRANCH}/${nb.ipynbPath}`;
    lines.push(
      `## Companion Python Notebook: ${nb.title}`,
      "",
      nb.summary,
      "",
      `- Open in molab (WASM): ${molabWasm}`,
      `- Open in Google Colab: ${colab}`,
      `- Download .py: ${fullUrl(`/downloads/${nb.pyPath}`)}`,
      `- Download .ipynb: ${fullUrl(`/downloads/${nb.ipynbPath}`)}`,
      `- Run locally: \`uvx marimo edit --sandbox ${nb.pyPath}\``,
      ""
    );
  }

  return lines.join("\n");
}

function buildSitemapXml(routes) {
  const urls = routes
    .map(
      (r) =>
        `  <url>\n    <loc>${fullUrl(r)}</loc>\n  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

function buildRobotsTxt() {
  return `User-agent: *
Allow: /

Sitemap: ${fullUrl("/sitemap.xml")}
`;
}

function main() {
  const routes = ["/", "/courses/", "/sandboxes/"];

  writeText("index.md", buildHomeMarkdown());
  writeText("courses.md", buildCurriculumMarkdown());

  let mdCount = 2;
  for (const course of COURSES) {
    routes.push(`/courses/${course.slug}/`);
    writeText(`courses/${course.slug}.md`, buildCourseMarkdown(course));
    mdCount++;

    for (const mod of course.modules) {
      routes.push(`/courses/${course.slug}/${mod.slug}/`);
      writeText(
        `courses/${course.slug}/${mod.slug}.md`,
        buildModuleMarkdown(course, mod)
      );
      mdCount++;
    }
  }

  writeText("sitemap.xml", buildSitemapXml(routes));
  writeText("robots.txt", buildRobotsTxt());

  console.log(
    `Generated ${mdCount} Markdown twins, sitemap.xml (${routes.length} URLs), and robots.txt for ${SITE_URL} (basePath="${BASE_PATH}").`
  );
}

main();
