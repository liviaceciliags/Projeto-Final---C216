import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const env = {
  ...process.env,
  POSTGRES_USER: "feira_test",
  POSTGRES_PASSWORD: "isolated_e2e_only",
  POSTGRES_DB: "feira_test",
  API_PORT: "8001",
  FRONTEND_PORT: "5174",
  VITE_API_URL: "http://127.0.0.1:8001",
  CORS_ORIGINS: "http://127.0.0.1:5174",
  COOKIE_SECURE: "false",
  E2E_BASE_URL: "http://127.0.0.1:5174",
  E2E_API_URL: "http://127.0.0.1:8001",
};
const compose = ["compose", "--project-name", "feira-e2e", "-f", "compose.yaml"];
function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, env, stdio: "inherit" });
  if (result.error) console.error(result.error.message);
  return result.status ?? 1;
}
let status = 1;
try {
  const up = run("docker", [...compose, "up", "--build", "-d", "--wait", "--wait-timeout", "180"]);
  if (up === 0) {
    status = run(process.execPath, ["frontend/node_modules/@playwright/test/cli.js", "test", "--config", "frontend/playwright.config.js", ...process.argv.slice(2)]);
  }
  if (status !== 0) run("docker", [...compose, "logs", "--tail", "100"]);
} finally {
  // Only the explicitly isolated test project and its disposable volume are removed.
  const cleanup = run("docker", [...compose, "down", "--volumes", "--remove-orphans"]);
  if (cleanup !== 0) status = cleanup;
}
process.exitCode = status;
