export const GITHUB_REPO =
  process.env.NEXT_PUBLIC_GITHUB_REPO ?? "alchemicduncan/robotics-concepts-dev";
export const GITHUB_BRANCH =
  process.env.NEXT_PUBLIC_GITHUB_BRANCH ?? "main";

export interface NotebookLinks {
  molabWasmUrl: string;
  molabCloudUrl: string;
  colabUrl: string;
  downloadPyUrl: string;
  downloadIpynbUrl: string;
  localCommand: string;
}

export function getNotebookLinks(
  pyPath: string,
  ipynbPath: string
): NotebookLinks {
  return {
    molabWasmUrl: `https://molab.marimo.io/github/${GITHUB_REPO}/blob/${GITHUB_BRANCH}/${pyPath}/wasm`,
    molabCloudUrl: `https://molab.marimo.io/github/${GITHUB_REPO}/blob/${GITHUB_BRANCH}/${pyPath}`,
    colabUrl: `https://colab.research.google.com/github/${GITHUB_REPO}/blob/${GITHUB_BRANCH}/${ipynbPath}`,
    downloadPyUrl: `/downloads/${pyPath}`,
    downloadIpynbUrl: `/downloads/${ipynbPath}`,
    localCommand: `uvx marimo edit --sandbox ${pyPath}`,
  };
}
