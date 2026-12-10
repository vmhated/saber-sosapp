// PostToolUse hook: formats the file Claude just edited with the project's Prettier.
import { spawnSync } from "node:child_process";
import path from "node:path";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;

const input = JSON.parse(raw || "{}");
const file = input.tool_input?.file_path ?? input.tool_response?.filePath;
if (!file) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const bin = path.join(root, "node_modules", "prettier", "bin", "prettier.cjs");

// --ignore-unknown skips file types Prettier can't handle; .prettierignore is respected.
spawnSync(process.execPath, [bin, "--write", "--ignore-unknown", "--log-level", "warn", file], {
  cwd: root,
  stdio: ["ignore", "ignore", "inherit"],
});
