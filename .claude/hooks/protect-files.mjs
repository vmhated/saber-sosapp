// PreToolUse hook: blocks Claude from editing files that must not be changed by hand.
import path from "node:path";

const PROTECTED = [
  { test: (p) => p === ".env" || p.startsWith(".env."), why: "contém credenciais" },
  { test: (p) => p === "src/routeTree.gen.ts", why: "é gerado pelo TanStack Router" },
  {
    test: (p) => p === "bun.lock" || p === "package-lock.json",
    why: "lockfile: use o gerenciador de pacotes",
  },
  {
    test: (p) => p.startsWith("supabase/migrations/"),
    why: "migrações antigas já aplicadas; crie novas em drizzle/migrations",
  },
];

let raw = "";
for await (const chunk of process.stdin) raw += chunk;

const input = JSON.parse(raw || "{}");
const file = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
if (!file) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const rel = path.relative(root, path.resolve(root, file)).split(path.sep).join("/");

const hit = PROTECTED.find((rule) => rule.test(rel));
if (hit) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: `Arquivo protegido: ${rel} (${hit.why}).`,
      },
    }),
  );
}
