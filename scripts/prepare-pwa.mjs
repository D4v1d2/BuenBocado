import { readFile, writeFile } from "node:fs/promises";
const buildId = (
  await readFile(new URL("../.next/BUILD_ID", import.meta.url), "utf8")
).trim();
await writeFile(
  new URL("../public/sw-build.js", import.meta.url),
  `self.BUENBOCADO_BUILD = ${JSON.stringify(buildId)};\nself.BUENBOCADO_LOCAL_PWA = ${process.env.BUENBOCADO_LOCAL_PWA === "1"};\n`,
);
console.log("PWA: cachés vinculadas a la compilación de Next.js.");
