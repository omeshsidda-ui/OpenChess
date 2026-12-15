import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

function runGit(args) {
  try {
    return execFileSync("git", args, {
      cwd: repoRoot,
      encoding: "utf8",
      timeout: 2000,
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function readProgressSnapshot() {
  try {
    const raw = readFileSync(path.join(repoRoot, "PROGRESS.md"), "utf8");
    const lines = raw.split(/\r?\n/);

    const nextIdx = lines.findIndex((line) => line.trim() === "## Next tasks");
    const nextSection =
      nextIdx >= 0
        ? lines
            .slice(nextIdx + 1)
            .filter((line) => line.trim().length > 0)
            .slice(0, 6)
        : [];

    const doneIdx = lines.findIndex((line) => line.trim() === "## Done");
    const recentDone =
      doneIdx >= 0
        ? lines
            .slice(doneIdx + 1, nextIdx > doneIdx ? nextIdx : undefined)
            .filter((line) => line.trim().startsWith("- "))
            .slice(0, 2)
            .map((line) => (line.length > 180 ? `${line.slice(0, 177)}...` : line))
        : [];

    return { nextSection, recentDone };
  } catch {
    return { nextSection: [], recentDone: [] };
  }
}

function main() {
  try {
    // Drain stdin safely so parent pipes never get EPIPE.
    readFileSync(0, "utf8");
  } catch {
    // Ignore missing or empty stdin.
  }

  try {
    const status = runGit(["status", "-sb"]);
    const commits = runGit(["log", "-n", "3", "--oneline"]);
    const { nextSection, recentDone } = readProgressSnapshot();

    const parts = [
      "OpenChess session snapshot (via .agents/hooks.json):",
      status ? `Git status:\n${status}` : "",
      commits ? `Recent commits:\n${commits}` : "",
      recentDone.length ? `Latest Done (PROGRESS.md):\n${recentDone.join("\n")}` : "",
      nextSection.length ? `Next tasks (PROGRESS.md):\n${nextSection.join("\n")}` : "",
      "Workflow: follow .agents/skills/openchess-dev/SKILL.md (and chesscom-ui-parity for UI tasks).",
    ].filter(Boolean);

    process.stdout.write(
      `${JSON.stringify({
        injectSteps: [
          {
            systemMessage: {
              systemMessage: parts.join("\n\n"),
            },
          },
        ],
      })}\n`,
    );
  } catch {
    process.stdout.write("{}\n");
  }
}

main();
