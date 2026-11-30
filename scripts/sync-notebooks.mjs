import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const NOTEBOOKS_DIR = path.join(ROOT, "notebooks");
const COLAB_DIR = path.join(NOTEBOOKS_DIR, "colab");
const PUBLIC_DOWNLOADS = path.join(ROOT, "public", "downloads", "notebooks");

const COLAB_BOOTSTRAP_SOURCE = [
  "# Google Colab setup: install marimo so interactive UI sliders & markdown helpers work out of the box\n",
  "import sys\n",
  'if "google.colab" in sys.modules:\n',
  "    import subprocess\n",
  '    subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", "marimo"])\n',
];

const COLAB_USAGE_CALLOUT =
  "\n\n> **Running in Google Colab?** Press `Shift + Enter` to run each cell from top to bottom. In Colab, sliders do not auto-run cells below them — after moving a slider, re-run the plotting cell below it to refresh the chart (or use **Run in Browser** on the lesson page for live reactive sliders).";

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

function injectColabFriendliness(parsed, stem) {
  // 1. Prepend a Colab marimo-install bootstrap cell so Cell 1 never crashes with ModuleNotFoundError
  const alreadyHasBootstrap = parsed.cells.some(
    (c) =>
      c.cell_type === "code" &&
      (Array.isArray(c.source) ? c.source.join("") : String(c.source || "")).includes(
        '"google.colab" in sys.modules'
      )
  );

  if (!alreadyHasBootstrap) {
    parsed.cells.unshift({
      cell_type: "code",
      execution_count: null,
      id: `${stem.slice(0, 24)}-colab-setup`,
      metadata: {},
      outputs: [],
      source: COLAB_BOOTSTRAP_SOURCE,
    });
  }

  // 2. Append a clear Colab execution hint to the first markdown cell
  const firstMd = parsed.cells.find((c) => c.cell_type === "markdown");
  if (firstMd) {
    const text = Array.isArray(firstMd.source)
      ? firstMd.source.join("")
      : String(firstMd.source || "");
    if (!text.includes("Running in Google Colab?")) {
      firstMd.source = [text.trimEnd() + COLAB_USAGE_CALLOUT + "\n"];
    }
  }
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

    injectColabFriendliness(parsed, nb.stem);
    fs.writeFileSync(nb.colabAbs, JSON.stringify(parsed, null, 2) + "\n", "utf8");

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
    `Successfully checked, exported (with Colab setup), and staged ${notebooks.length} companion notebook(s).`
  );
}

main();
