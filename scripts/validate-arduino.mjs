import { spawn } from "node:child_process";
import { access } from "node:fs/promises";
import { resolve } from "node:path";

const cli = resolve(
  process.env.DSW_TEST_CLI ?? ".workshop-validation/tools/arduino-cli-1.6.0/arduino-cli.exe",
);
const data = resolve(process.env.DSW_TEST_ARDUINO_DATA ?? ".workshop-validation/arduino");
try {
  await access(cli);
  await access(resolve(data, "data/packages/arduino/hardware/avr/1.8.6/platform.txt"));
} catch {
  console.error(
    "Prepare o Arduino CLI e o core arduino:avr@1.8.6 em um diretório isolado antes de validar. Consulte docs/WORKSHOP_VALIDATION.md. Nenhuma ferramenta será instalada automaticamente.",
  );
  process.exit(1);
}
const child = spawn(
  process.execPath,
  ["node_modules/vitest/vitest.mjs", "run", "tests/arduino.integration.test.ts"],
  { stdio: "inherit", shell: false, env: { ...process.env, DSW_TEST_CLI: cli, DSW_TEST_ARDUINO_DATA: data } },
);
child.once("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
child.once("close", (code) => {
  process.exitCode = code ?? 1;
});
