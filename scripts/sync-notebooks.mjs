import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const NOTEBOOKS_DIR = path.join(ROOT, "notebooks");
const COLAB_DIR = path.join(NOTEBOOKS_DIR, "colab");
const PUBLIC_DOWNLOADS = path.join(ROOT, "public", "downloads", "notebooks");

function findCourseNotebooks() {
  if (!fs.existsSync(NOTEBOOKS_DIR)) return [];
  const entries = fs.readdirSync(NOTEBOOKS_DIR, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith("course-")) continue;
    const courseDir = path.join(NOTEBOOKS_DIR, entry.name);
    const files = fs
      .readdirSync(courseDir)
      .filter((f) => f.endsWith(".py"))
      .sort();

    for (const file of files) {
      results.push({
        courseFolder: entry.name,
        fileName: file,
        stem: file.replace(/\.py$/, ""),
        srcAbs: path.join(courseDir, file),
        relPy: `notebooks/${entry.name}/${file}`,
        colabAbs: path.join(
          COLAB_DIR,
          entry.name,
          `${file.replace(/\.py$/, "")}.ipynb`
        ),
        relIpynb: `notebooks/colab/${entry.name}/${file.replace(/\.py$/, "")}.ipynb`,
      });
    }
  }
  return results;
}

function runMarimo(args) {
  execFileSync(
    "uvx",
    ["--python", "3.12", "--with", "nbformat", "marimo", ...args],
    {
      cwd: ROOT,
      stdio: "inherit",
    }
  );
}

function main() {
  const notebooks = findCourseNotebooks();
  if (notebooks.length === 0) {
    console.log("No course notebooks found under notebooks/course-*/");
    return;
  }

  console.log(`Checking ${notebooks.length} marimo notebook(s)...`);
  runMarimo(["check", ...notebooks.map((n) => n.relPy)]);

  for (const nb of notebooks) {
    fs.mkdirSync(path.dirname(nb.colabAbs), { recursive: true });
    fs.rmSync(nb.colabAbs, { force: true });
    console.log(`Exporting ${nb.relPy} -> ${nb.relIpynb}`);
    runMarimo(["export", "ipynb", nb.relPy, "-o", nb.relIpynb]);

    const raw = fs.readFileSync(nb.colabAbs, "utf8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.cells) || parsed.cells.length === 0) {
      throw new Error(`Exported notebook ${nb.relIpynb} has no cells`);
    }

    const publicPy = path.join(PUBLIC_DOWNLOADS, nb.courseFolder, nb.fileName);
    const publicIpynb = path.join(
      PUBLIC_DOWNLOADS,
      "colab",
      nb.courseFolder,
      `${nb.stem}.ipynb`
    );
    fs.mkdirSync(path.dirname(publicPy), { recursive: true });
    fs.mkdirSync(path.dirname(publicIpynb), { recursive: true });
    fs.copyFileSync(nb.srcAbs, publicPy);
    fs.copyFileSync(nb.colabAbs, publicIpynb);
  }

  console.log(
    `Successfully checked, exported, and staged ${notebooks.length} companion notebook(s).`
  );
}

main();
