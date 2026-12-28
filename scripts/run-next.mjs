import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const [command, ...args] = process.argv.slice(2);

if (!command) {
  console.error("Usage: node scripts/run-next.mjs <next-command> [options]");
  process.exit(2);
}

const portOptionIndex = args.indexOf("--port");
const port = portOptionIndex >= 0 ? args[portOptionIndex + 1] : process.env.PORT || "4352";
const environment = { ...process.env };
if (command === "dev" && !environment.NEXT_PUBLIC_SITE_URL?.trim()) {
  environment.NEXT_PUBLIC_SITE_URL = `http://127.0.0.1:${port}`;
}

const next = spawn(process.execPath, [require.resolve("next/dist/bin/next"), command, ...args], {
  stdio: "inherit",
  env: environment,
});

next.on("error", (error) => {
  console.error(`Unable to start Next.js: ${error.message}`);
  process.exitCode = 1;
});

next.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
