import { spawn } from "node:child_process";

const isWindows = process.platform === "win32";
const child = spawn(
  isWindows ? "npm.cmd" : "npm",
  ["run", "build", "--", "--webpack"],
  {
    stdio: "inherit",
    shell: isWindows,
    env: { ...process.env, BUENBOCADO_LOCAL_PWA: "1" },
  },
);

child.on("error", (error) => {
  console.error("No se pudo iniciar la compilación local de la PWA.", error);
  process.exitCode = 1;
});
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
